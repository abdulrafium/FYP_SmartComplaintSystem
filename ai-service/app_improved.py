"""
🚀 Improved Complaint Classification System - Flask API
Production-ready inference with robust fallback mechanisms
"""

import os
os.environ["CUDA_VISIBLE_DEVICES"] = ""  # Force CPU

from flask import Flask, request, jsonify, render_template
import re
import pickle
import numpy as np
import pandas as pd
from sentence_transformers import SentenceTransformer
import torch
import torch.nn as nn
import torch.nn.functional as F
import faiss

# =============================================
# 🔧 Configuration
# =============================================
DATASET_PATH = "Dataset/final_balanced_datasett.csv"
MODELS_PATH = "Models"

MODEL_PATH = f"{MODELS_PATH}/complaint_model.pt"
FAISS_PATH = f"{MODELS_PATH}/complaint_index.faiss"
LABEL_ENCODER_PATH = f"{MODELS_PATH}/label_encoders.pkl"

device = "cpu"

# =============================================
# 🏗️ Define Model Architecture (must match training)
# =============================================
class ImprovedComplaintClassifier(nn.Module):
    def __init__(self, input_dim, hidden_dims, num_classes, dropout=0.3):
        super().__init__()
        
        # Shared feature extractor
        self.shared = nn.Sequential(
            nn.Linear(input_dim, hidden_dims[0]),
            nn.LayerNorm(hidden_dims[0]),
            nn.ReLU(),
            nn.Dropout(dropout),
            
            nn.Linear(hidden_dims[0], hidden_dims[1]),
            nn.LayerNorm(hidden_dims[1]),
            nn.ReLU(),
            nn.Dropout(dropout),
            
            nn.Linear(hidden_dims[1], hidden_dims[2]),
            nn.LayerNorm(hidden_dims[2]),
            nn.ReLU(),
            nn.Dropout(dropout/2)
        )
        
        # Task-specific heads
        self.complaint_head = nn.Linear(hidden_dims[2], num_classes['ComplaintType'])
        self.department_head = nn.Linear(hidden_dims[2], num_classes['Department'])
        self.role_head = nn.Linear(hidden_dims[2], num_classes['AssignedRole'])
        self.urgency_head = nn.Linear(hidden_dims[2], num_classes['Urgency'])
        
    def forward(self, x):
        features = self.shared(x)
        return {
            'ComplaintType': self.complaint_head(features),
            'Department': self.department_head(features),
            'AssignedRole': self.role_head(features),
            'Urgency': self.urgency_head(features)
        }

# =============================================
# 🔥 Load Resources
# =============================================
print("⏳ Loading models and resources...")

# Load SentenceTransformer
embedding_model = SentenceTransformer('all-MiniLM-L6-v2', device=device)

# Load label encoders
with open(LABEL_ENCODER_PATH, "rb") as f:
    label_encoders = pickle.load(f)

num_classes = {col: len(label_encoders[col].classes_) for col in label_encoders}

# Initialize and load PyTorch model
model = ImprovedComplaintClassifier(
    input_dim=384,  # all-MiniLM-L6-v2 embedding size
    hidden_dims=[512, 256, 128],
    num_classes=num_classes,
    dropout=0.3
).to(device)

model.load_state_dict(torch.load(MODEL_PATH, map_location=device))
model.eval()

# Load FAISS index
index = faiss.read_index(FAISS_PATH)

# Load dataset for retrieval fallback
df = pd.read_csv(DATASET_PATH)

print("✅ All models loaded successfully!")

# =============================================
# 🛠️ Helper Functions
# =============================================
def clean_text(text):
    """Clean text while preserving important information"""
    text = str(text).lower().strip()
    text = re.sub(r'[^a-z0-9\s\-]', ' ', text)
    text = re.sub(r'\s+', ' ', text).strip()
    return text

def extract_ab_block(text):
    """Extract AB block from complaint text - supports AB-1, AB-I, IT-V, etc."""
    patterns = [
        r'\bit[-\s]?v\b',  # IT-V, IT V, ITV
        r'\bit[-\s]?iv\b',  # IT-IV
        r'\bit[-\s]?iii\b',  # IT-III
        r'\bit[-\s]?ii\b',  # IT-II (must come before IT-I to avoid false match)
        r'\bit[-\s]?i\b(?!\s*dept|\s*department)',  # IT-I but NOT "IT dept" or "IT department"
        r'\bit[-\s]?(5|4|3|2|1)\b',  # IT-5, IT5, etc.
        r'\bab[-\s]?([1-5])\b',
        r'\bab[-\s]?(i{1,3}|iv|v)\b',
        r'\bacademic\s+block[-\s]?([1-5]|i{1,3}|iv|v)\b',
        r'\broom\s+\d+\s+(ab|it)[-\s]?([1-5]|i{1,3}|iv|v)\b',
        r'\b(ab|it)[-\s]?(i{1,3}|iv|v)\s+lab',  # IT-V lab, AB-III lab
        r'\blab\s+(ab|it)[-\s]?(i{1,3}|iv|v)\b'  # lab IT-V, lab AB-II
    ]
    
    roman_to_num = {"i": "1", "ii": "2", "iii": "3", "iv": "4", "v": "5"}
    
    for pattern in patterns:
        match = re.search(pattern, text, re.IGNORECASE)
        if match:
            # Handle IT-V style (no capture group) or lab patterns
            if 'it' in pattern and match.group(0):
                full_match = match.group(0).lower().replace('-', '').replace(' ', '')
                # Extract just the block identifier
                if 'itv' in full_match or 'it5' in full_match or 'labv' in full_match or 'labiv' in full_match and 'v' == full_match[-1]:
                    return "AB-5"
                elif 'itiv' in full_match or 'it4' in full_match:
                    return "AB-4"
                elif 'itiii' in full_match or 'it3' in full_match:
                    return "AB-3"
                elif 'itii' in full_match or 'it2' in full_match:
                    return "AB-2"
                elif ('iti' in full_match or 'it1' in full_match) and 'itiii' not in full_match and 'itii' not in full_match:
                    return "AB-1"
            # Handle patterns with capture groups
            elif match.groups():
                # Get the last group which should be the block number/roman
                block_id = match.groups()[-1].lower()
                block_num = roman_to_num.get(block_id, block_id)
                return f"AB-{block_num}"
    
    return None

# =============================================
# 🧠 Rule-Based Corrections
# =============================================
def apply_department_rules(text, ml_pred, confidence):
    """Apply deterministic department rules - only for low confidence or clear patterns"""
    text = clean_text(text)
    
    # Rule 1: AB/IT block specific issues (HIGHEST PRIORITY - always apply when block detected)
    block = extract_ab_block(text)
    if block and any(k in text for k in ["wifi", "internet", "network", "projector", "computer", "printer", "lab", "labs"]):
        block_map = {
            "AB-1": "IT – AB I",
            "AB-2": "IT – AB II",
            "AB-3": "IT – AB III",
            "AB-4": "IT – AB IV",
            "AB-5": "IT – AB V"
        }
        return block_map.get(block, ml_pred)
    
    # Trust good ML predictions for non-block issues
    if confidence > 0.7:
        return ml_pred
    
    # Rule 2: Portal/CMS/LMS issues (CHECK FIRST - higher priority than transcript)
    if "cms" in text and "lms" not in text:
        if any(k in text for k in ["portal", "slow", "result", "grade", "marks"]):
            return "ICT Software (CMS Section)"
    
    if "lms" in text:
        if any(k in text for k in ["portal", "grade", "marks", "result", "access", "course", "update", "slow"]):
            return "ICT Software (LMS Section)"
    
    # Rule 3: Transcript/Degree issues → Examination (only if NOT portal issue)
    if any(k in text for k in ["transcript", "degree", "convocation"]) and \
       not any(k in text for k in ["cms portal", "lms portal", "portal slow", "portal issue"]):
        return "Examination"
    
    # Rule 4: Library WiFi → IT AB IV (only if library explicitly mentioned)
    if "library" in text and any(k in text for k in ["wifi", "internet", "network"]) and \
       not any(k in text for k in ["space", "crowd", "seat", "capacity"]):
        return "IT – AB IV"
    
    # Rule 5: Library capacity issues
    if "library" in text and any(k in text for k in ["space", "crowd", "seat", "full", "capacity"]):
        return "Library"
    
    # Rule 6: Campus-wide network (only if explicitly campus-wide)
    if any(k in text for k in ["whole campus", "entire campus", "campus wifi", "campus internet", "university wide"]) and \
       any(k in text for k in ["wifi", "internet", "network"]) and not block:
        return "ICT Networking"
    
    # Rule 7: Maintenance issues
    if any(k in text for k in ["ac", "fan", "light", "power", "electric", "leak", "water", "chair", "table"]) and \
       not any(k in text for k in ["wifi", "network", "internet", "computer", "projector"]):
        return "Maintenance"
    
    # Rule 8: Transport issues
    if any(k in text for k in ["transport", "van", "bus", "route", "pick", "drop"]):
        return "Transportation"
    
    # Rule 9: ID card issues
    if "id" in text and "card" in text:
        return "Admission"
    
    return ml_pred

def apply_complaint_type_rules(text, ml_pred, confidence):
    """Apply deterministic complaint type rules"""
    text = clean_text(text)
    
    # CMS vs LMS portal issues (HIGHEST PRIORITY - always check first)
    if "lms" in text:
        if any(k in text for k in ["grade", "marks", "result", "update", "portal", "access", "slow", "not updating"]):
            return "LMS Access"
        return "LMS Access"
    
    if "cms" in text and "lms" not in text:
        if "portal" in text or "slow" in text:
            return "Portal corrections"
        if any(k in text for k in ["result", "grade", "marks"]):
            return "CMS Result Issues"
    
    # Trust good predictions for non-portal issues
    if confidence > 0.7:
        return ml_pred
    
    # Transcript/Degree issues (only if NOT a portal complaint)
    if any(k in text for k in ["transcript", "degree", "convocation"]) and \
       not any(k in text for k in ["cms portal", "lms portal", "portal slow", "portal issue"]):
        return "Degree / Transcript Issues"
    
    # WiFi/Internet issues
    if any(k in text for k in ["wifi", "internet", "network"]):
        if any(k in text for k in ["campus", "whole", "entire", "university wide"]):
            return "Internet / LAN / WAN"
        return "Wi-Fi Complaints"
    
    # Projector issues
    if any(k in text for k in ["projector", "screen"]):
        return "Computers, Projectors, Wi-Fi, Student Issues"
    
    # Computer/PC issues
    if any(k in text for k in ["computer", "pc", "system", "printer"]):
        return "Computers, Projectors, Wi-Fi, Student Issues"
    
    # Maintenance
    if any(k in text for k in ["ac", "fan", "light", "electric", "leak", "water", "chair", "table"]):
        return "AC / Electrical / Furniture / Classroom"
    
    # Library capacity
    if "library" in text and any(k in text for k in ["space", "crowd", "seat", "full", "capacity"]):
        return "Capacity Issues"
    
    # Transport
    if any(k in text for k in ["transport", "van", "bus", "route", "pick", "drop", "lost"]):
        return "Lost Items / Route clashes / Pick-drop issues"
    
    # ID card
    if "id" in text and "card" in text:
        return "ID card issues"
    
    return ml_pred

# =============================================
# 🎯 Department-ComplaintType-Role Mapping
# =============================================
ROLE_MAP = {
    "Library": {
        "Wi-Fi Complaints": "IT Assistant – AB-IV (Mr. Jawad)",
        "Capacity Issues": "Higher Management",
        "Security, AC, Books, Other": "Deputy Chief Librarian (Mr. Naveed)"
    },
    "IT – AB I": {
        "Computers, Projectors, Wi-Fi, Student Issues": "IT Assistant – AB-I (Mr. Arshad Ali)",
        "Wi-Fi Complaints": "IT Assistant – AB-I (Mr. Arshad Ali)"
    },
    "IT – AB II": {
        "Computers, Projectors, Wi-Fi, Student Issues": "IT Assistant – AB-II (Mr. Abdul Jabbar)",
        "Wi-Fi Complaints": "IT Assistant – AB-II (Mr. Abdul Jabbar)"
    },
    "IT – AB III": {
        "Computers, Projectors, Wi-Fi, Student Issues": "IT Assistant – AB-III (Mr. Faheem Gul)",
        "Wi-Fi Complaints": "IT Assistant – AB-III (Mr. Faheem Gul)"
    },
    "IT – AB IV": {
        "Wi-Fi Complaints": "IT Assistant – AB-IV (Mr. Jawad)",
        "Computers, Projectors, Wi-Fi, Student Issues": "IT Assistant – AB-IV (Mr. Jawad)"
    },
    "IT – AB V": {
        "Computers, Projectors, Wi-Fi, Student Issues": "IT Assistant – AB-V (Mr. Sharjeel)",
        "Wi-Fi Complaints": "IT Assistant – AB-V (Mr. Sharjeel)"
    },
    "Maintenance": {
        "AC / Electrical / Furniture / Classroom": "Program Officer"
    },
    "Admission": {
        "ID card issues": "Administration",
        "Portal corrections": "Administration"
    },
    "Examination": {
        "Exam Schedules / Course Conflicts": "Mr. Haseebullah – Additional Controller",
        "Degree / Transcript Issues": "Mr. Asadullah – Additional Controller",
        "CMS Result Issues": "Mr. Hassnain – Assistant Controller",
        "Portal corrections": "Mr. Hassnain – Assistant Controller"
    },
    "ICT Software (CMS Section)": {
        "Portal corrections": "CMS Administration",
        "CMS Result Issues": "CMS Administration"
    },
    "ICT Software (LMS Section)": {
        "Course Creation": "LMS Administration",
        "LMS Access": "LMS Administration",
        "Student Enrollment in Courses": "LMS Administration",
        "Portal corrections": "LMS Administration"
    },
    "ICT Networking": {
        "Internet / LAN / WAN": "Network Admin",
        "Wi-Fi Complaints": "Network Admin"
    },
    "Transportation": {
        "Lost Items / Route clashes / Pick-drop issues": "Head of Transport (Deputy Registrar)"
    },
    "Security": {
        "ID card verification / Guard behavior / Visitor entry / Harassment": "Security Officer"
    },
    "CDC (Students' Affairs)": {
        "Internships / Industrial visits / Student activities / SISC matters": "Assistant Manager – Student Affairs (CDC)"
    }
}

def get_role(department, complaint_type):
    """Get assigned role based on department and complaint type"""
    return ROLE_MAP.get(department, {}).get(complaint_type, "Higher Management")

# =============================================
# 🎯 Main Prediction Function
# =============================================
def predict_complaint(text, confidence_threshold=0.6, unknown_threshold=0.35):
    """
    Predict all outputs for a complaint with hybrid ML + rule-based approach
    Returns 'Unassigned' for very low confidence predictions
    """
    # Clean text
    clean = clean_text(text)
    
    # Generate embedding
    embedding = embedding_model.encode([clean])
    embedding_tensor = torch.tensor(embedding, dtype=torch.float32).to(device)
    
    # Neural network prediction
    with torch.no_grad():
        outputs = model(embedding_tensor)
    
    # Get predictions and confidences
    predictions = {}
    confidences = {}
    
    for key in outputs:
        probs = F.softmax(outputs[key], dim=1).cpu().numpy()[0]
        pred_idx = np.argmax(probs)
        predictions[key] = label_encoders[key].inverse_transform([pred_idx])[0]
        confidences[key] = float(probs[pred_idx])
    
    # Check if complaint is completely unknown (very low confidence)
    avg_confidence = (confidences['Department'] + confidences['ComplaintType']) / 2
    
    if avg_confidence < unknown_threshold:
        # This complaint type is not in our system
        return {
            'ComplaintType': 'Unassigned',
            'Department': 'Unassigned',
            'AssignedRole': 'Unassigned',
            'Urgency': 'Unassigned',
            'is_unknown': True,
            'message': 'This complaint will be assigned to the responsible department soon. Our team will review and route it appropriately.'
        }
    
    # FAISS retrieval fallback for low confidence
    if confidences['Department'] < confidence_threshold or confidences['ComplaintType'] < confidence_threshold:
        embedding_normalized = embedding.copy()
        faiss.normalize_L2(embedding_normalized)
        distances, indices = index.search(embedding_normalized.astype('float32'), k=5)
        
        similar_samples = df.iloc[indices[0]]
        
        # Use majority voting from top-5
        if confidences['Department'] < confidence_threshold:
            predictions['Department'] = similar_samples['Department'].mode()[0]
        if confidences['ComplaintType'] < confidence_threshold:
            predictions['ComplaintType'] = similar_samples['ComplaintType'].mode()[0]
    
    # Apply rule-based corrections
    final_dept = apply_department_rules(text, predictions['Department'], confidences['Department'])
    final_ctype = apply_complaint_type_rules(text, predictions['ComplaintType'], confidences['ComplaintType'])
    
    # Get role based on final department and complaint type
    final_role = get_role(final_dept, final_ctype)
    
    # Special routing for Library complaints based on assigned role
    # This ensures complaints appear in the correct department dashboard
    if final_dept == "Library":
        if "IT Assistant – AB-IV" in final_role:
            # Library WiFi complaints go to IT - AB IV dashboard
            final_dept = "IT – AB IV"
        elif final_role == "Higher Management":
            # Library capacity complaints go to Higher Management dashboard
            final_dept = "Higher Management"
        # Other library complaints remain in Library department (Deputy Chief Librarian)
    
    return {
        'ComplaintType': final_ctype,
        'Department': final_dept,
        'AssignedRole': final_role,
        'Urgency': predictions['Urgency'],
        'is_unknown': False
    }

# =============================================
# 🌐 Flask API
# =============================================
app = Flask(__name__)

@app.route("/")
def home():
    return render_template("index.html")

@app.route("/predict", methods=["POST"])
def predict():
    query = request.form.get("complaint")
    
    if not query or not query.strip():
        return jsonify({"error": "Please enter complaint text"}), 400
    
    try:
        result = predict_complaint(query)
        
        response = {
            "complaint": query,
            "department": result["Department"],
            "category": result["ComplaintType"],
            "assignedrole": result["AssignedRole"],
            "urgency": result["Urgency"]
        }
        
        # Add message for unknown complaints
        if result.get('is_unknown', False):
            response["message"] = result["message"]
            response["status"] = "pending_review"
        else:
            response["status"] = "assigned"
        
        return jsonify(response)
    except Exception as e:
        return jsonify({"error": f"Prediction failed: {str(e)}"}), 500

if __name__ == "__main__":
    print("\n" + "="*60)
    print("🚀 Improved Complaint Classification System")
    print("="*60)
    print("✅ Neural Network Model: Loaded")
    print("✅ FAISS Retrieval: Ready")
    print("✅ Rule-Based Corrections: Active")
    print("="*60 + "\n")
    
    app.run(debug=True, host='0.0.0.0', port=5000)
