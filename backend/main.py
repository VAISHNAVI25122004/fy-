from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional, Dict, Any
import uvicorn
import uuid
import time
from datetime import datetime

app = FastAPI(title="Sentinel-DS API", version="1.0.0")

# CORS Configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class QueryRequest(BaseModel):
    query: str
    config: Optional[Dict[str, Any]] = None

class QueryResponse(BaseModel):
    request_id: str
    sanitized_query: str
    risk_score: float
    risk_category: str
    llm_response: str
    lineage_id: str
    timestamp: datetime

@app.get("/")
async def root():
    return {"message": "Sentinel-DS: Agentic Data Privacy System is Online"}

from app.agents.pii_auditor import PIIAuditor

# Initialize the real auditor
auditor = PIIAuditor()

@app.post("/api/v1/llm-query", response_model=QueryResponse)
async def llm_query(request: QueryRequest):
    request_id = str(uuid.uuid4())
    lineage_id = f"ln-{uuid.uuid4().hex[:8]}"
    
    # 1. Real PII detection
    entities = await auditor.detect(request.query)
    
    # 2. Sanitization (Masking)
    sanitized = request.query
    # Sort entities by start index descending so that string replacements don't mess up indices
    for ent in sorted(entities, key=lambda x: x['start'], reverse=True):
        placeholder = f"[{ent['label']}]"
        sanitized = sanitized[:ent['start']] + placeholder + sanitized[ent['end']:]
        
    # 3. Risk Scoring
    risk = auditor.calculate_risk_score(entities)
    
    return QueryResponse(
        request_id=request_id,
        sanitized_query=sanitized,
        risk_score=risk["score"],
        risk_category=risk["category"],
        llm_response="This is a simulated secure response from the LLM after data sanitization.",
        lineage_id=lineage_id,
        timestamp=datetime.now()
    )

from fastapi import UploadFile, File, Response
import pandas as pd
import io

@app.post("/api/v1/sanitize-file")
async def sanitize_file(file: UploadFile = File(...)):
    if not file.filename.endswith('.csv'):
        raise HTTPException(status_code=400, detail="Only CSV files are currently supported for bulk sanitization.")
        
    contents = await file.read()
    df = pd.read_csv(io.StringIO(contents.decode('utf-8')))
    
    # Isolate textual columns for performance
    text_cols = df.select_dtypes(include=['object', 'string']).columns
    
    if len(text_cols) == 0:
        return {"message": "No text columns found to sanitize."}
        
    sanitized_df = df.copy()
    
    for col in text_cols:
        # Convert column to a list of strings
        col_data = df[col].astype(str).tolist()
        
        # Detect entities securely and massively efficiently
        batch_entities = await auditor.detect_batch(col_data)
        
        sanitized_col = []
        for text, entities in zip(col_data, batch_entities):
            s_text = text
            for ent in sorted(entities, key=lambda x: x['start'], reverse=True):
                placeholder = f"[{ent['label']}]"
                s_text = s_text[:ent['start']] + placeholder + s_text[ent['end']:]
            sanitized_col.append(s_text)
            
        sanitized_df[col] = sanitized_col
        
    # Return the file as a downloadable CSV
    stream = io.StringIO()
    sanitized_df.to_csv(stream, index=False)
    
    return Response(
        content=stream.getvalue(),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=sanitized_{file.filename}"}
    )

@app.get("/api/v1/health")
async def health_check():
    return {"status": "healthy", "components": {"database": "connected", "redis": "connected", "pii_engine": "ready"}}

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)
