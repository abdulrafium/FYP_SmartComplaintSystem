"""
🚀 Complaint Prediction Service for Backend Integration
Accepts complaints from the main application and returns AI predictions
"""

import os
os.environ["CUDA_VISIBLE_DEVICES"] = ""  # Force CPU

import sys
import json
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
def initialize_models():
    """Initialize and load all AI models"""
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
    
    return embedding_model, model, label_encoders, index, df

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
def contains_any(text, keywords):
    """Check whether complaint text contains any keyword/phrase."""
    for keyword in keywords:
        pattern = r'\b{}\b'.format(re.escape(keyword))
        if re.search(pattern, text):
            return True
    return False


def is_supported_complaint(text):
    """Return True if complaint belongs to the supported department matrix."""
    text = clean_text(text)

    supported_keywords = [
        # Library
        "library", "books", "book", "capacity", "seat", "crowd", "space",

        # IT / Labs / blocks
        "academic block", "admin block", "it admin block", "ab-1", "ab-2", "ab-3", "ab-4", "ab-5",
        "lab", "labs", "computer", "projector",
        "keyboard", "mouse", "printer", "windows", "reinstall", "hardware", "software",

        # CMS / LMS / portals
        "cms", "lms", "attendance", "enrollment", "enrolment", "drop", "withdraw",
        "course creation", "student portal", "faculty", "password reset", "portal",

        # Admission
        "admission", "application", "id card", "renew", "expire", "lost card",

        # Networking
        "network", "internet", "wifi", "lan", "wan",

        # Transport
        "transport", "bus", "route", "point", "points", "lost item",

        # Security
        "security", "guard", "visitor", "harassment", "verification",

        # Maintenance
        "ac", "electrical", "electric", "furniture", "classroom", "booking", "rescheduling",
        "fan", "light", "water", "leak",

        # CDC
        "internship", "industrial visit", "student activities", "sisc",

        # Examination
        "exam", "course conflict", "schedule", "transcript", "degree", "result",
    ]

    return contains_any(text, supported_keywords)


def apply_department_rules(text, ml_pred, confidence):
    """Apply deterministic department rules aligned with the approved routing matrix."""
    text = clean_text(text)

    it_issue_keywords = [
        "wifi", "internet", "network", "projector", "computer", "printer", "lab", "labs",
        "hardware", "software", "keyboard", "mouse", "windows", "reinstall", "ac",
    ]

    result_core_keywords = ["result", "results", "marks", "grade", "grades"]
    result_issue_keywords = ["delay", "delayed", "upload", "uploaded", "wrong", "issue", "issues", "not"]

    # Rule 1: AB/IT block specific issues (highest priority)
    block = extract_ab_block(text)
    if block and contains_any(text, it_issue_keywords):
        block_map = {
            "AB-1": "IT – AB I",
            "AB-2": "IT – AB II",
            "AB-3": "IT – AB III",
            "AB-4": "IT – AB IV",
            "AB-5": "IT – AB V"
        }
        return block_map.get(block, ml_pred)

    # Rule 2: IT Admin Block mostly network issues
    if contains_any(text, ["it admin block", "admin block"]) and contains_any(text, ["network", "wifi", "internet", "lan", "wan"]):
        return "IT – Admin Block"

    # Rule 3: Library-related routing
    if "library" in text:
        if contains_any(text, ["wifi", "internet", "network"]):
            return "IT – AB IV"
        return "Library"

    # Rule 4: Admission issues (fixes delayed application complaints)
    if contains_any(text, [
        "admission application", "admission applications", "application delay", "delay in processing",
        "processing admission", "admission office", "no response from office", "admission form",
        "id card", "student portal correction", "portal correction", "name correction", "details update",
    ]):
        return "Admission"

    # Rule 5: Result issues are handled by Examination (Mr. Hassnain)
    if contains_any(text, result_core_keywords) and contains_any(text, result_issue_keywords):
        return "Examination"

    # Rule 6: LMS/CMS issues
    if "lms" in text or contains_any(text, ["course creation", "student enrollment in courses", "enroll in course", "enrol in course"]):
        return "ICT Software (LMS Section)"

    if "cms" in text or contains_any(text, ["attendance", "withdraw", "drop", "enrollment", "enrolment"]):
        # CMS result issues are handled by Examination according to provided mapping
        if contains_any(text, ["result issue", "result not", "wrong result", "marks issue"]) and "exam" in text:
            return "Examination"
        return "ICT Software (CMS Section)"

    # Rule 7: Examination issues
    if contains_any(text, ["transcript", "degree", "convocation"]):
        return "Examination"

    if contains_any(text, ["exam schedule", "date sheet", "course conflict", "exam clash", "schedule conflict"]):
        return "Examination"

    # Rule 8: Campus-wide/networking issues
    if contains_any(text, ["whole campus", "entire campus", "campus wifi", "campus internet", "university wide"]) and \
       contains_any(text, ["wifi", "internet", "network", "lan", "wan"]) and not block:
        return "ICT Networking"

    if contains_any(text, ["software installation", "install software", "new software", "faculty request"]) and not block:
        return "ICT Networking"

    # Rule 9: Transportation
    if contains_any(text, [
        "transport", "van", "bus", "route", "point", "points", "lost item", "lost items"
    ]):
        return "Transportation"

    # Rule 10: Security
    if contains_any(text, ["guard behavior", "visitor entry", "harassment", "id card verification", "security officer"]):
        return "Security"

    # Rule 11: Maintenance
    if contains_any(text, ["ac", "fan", "light", "power", "electric", "electrical", "leak", "water", "chair", "table", "furniture", "classroom booking", "classroom rescheduling"]):
        return "Maintenance"

    # Rule 12: CDC
    if contains_any(text, ["internship", "industrial visit", "student activities", "sisc"]):
        return "CDC (Students' Affairs)"

    # For high-confidence ML predictions in supported departments, allow ML fallback.
    if confidence > 0.75 and ml_pred in ROLE_MAP:
        return ml_pred

    return ml_pred


def apply_complaint_type_rules(text, ml_pred, confidence):
    """Apply deterministic complaint-type rules aligned with approved taxonomy."""
    text = clean_text(text)

    result_core_keywords = ["result", "results", "marks", "grade", "grades"]
    result_issue_keywords = ["delay", "delayed", "upload", "uploaded", "wrong", "issue", "issues", "not"]

    if "library" in text:
        if contains_any(text, ["wifi", "internet", "network"]):
            return "Wi-Fi Complaints"
        if contains_any(text, ["capacity", "space", "seat", "crowd", "full"]):
            return "Capacity Issues"
        return "Security, AC, Books, and Other Issues related to Library"

    if contains_any(text, ["admission application", "admission applications", "application delay", "delay in processing", "admission office", "no response from office"]):
        return "Admission Application Issues"

    if "id card" in text:
        return "ID card issues"

    if contains_any(text, ["student portal correction", "portal correction", "name correction", "details update"]):
        return "Portal corrections"

    # All result upload/delay/wrong-mark issues map to CMS Result Issues.
    if contains_any(text, result_core_keywords) and contains_any(text, result_issue_keywords):
        return "CMS Result Issues"

    if contains_any(text, ["exam schedule", "date sheet", "course conflict", "exam clash", "schedule conflict"]):
        return "Exam Schedules / Course Conflicts"

    if contains_any(text, ["transcript", "degree", "convocation"]):
        return "Degree / Transcript Issues"

    if "lms" in text:
        if contains_any(text, ["course creation", "create course"]):
            return "Course Creation"
        if contains_any(text, ["student enrollment in courses", "enroll in course", "enrol in course"]):
            return "Student Enrollment in Courses"
        return "LMS Access / Password Reset"

    if "cms" in text:
        if contains_any(text, ["result", "marks", "grade", "grades"]):
            return "CMS Result Issues"
        if contains_any(text, ["attendance", "enrollment", "enrolment", "drop", "withdraw", "password reset", "student query", "faculty query"]):
            return "Grades / Enrollment / Attendance / Withdraw / Password Reset"
        return "Student / Faculty Queries"

    if contains_any(text, ["wifi", "internet", "network", "lan", "wan"]):
        if contains_any(text, ["whole campus", "entire campus", "campus", "university wide"]):
            return "Internet / LAN / WAN"
        return "Wi-Fi Complaints"

    if contains_any(text, ["software installation", "install software", "new software", "faculty request"]):
        return "Software Installation Requests"

    if contains_any(text, ["projector", "screen", "computer", "pc", "system", "printer", "keyboard", "mouse", "lab", "labs", "windows", "reinstall"]):
        return "Computers, Projectors, Wi-Fi, Student Issues"

    if contains_any(text, ["ac", "fan", "light", "electric", "electrical", "leak", "water", "chair", "table", "furniture", "classroom booking", "classroom rescheduling"]):
        return "AC / Electrical / Furniture / Classroom"

    if contains_any(text, [
        "transport", "van", "bus", "route", "point", "points", "lost item", "lost items"
    ]):
        return "Lost Items / Route clashes / Pick-drop issues"

    if contains_any(text, ["id card verification", "guard behavior", "visitor entry", "harassment", "security"]):
        return "ID card verification / Guard behavior / Visitor entry / Harassment"

    if contains_any(text, ["internship", "industrial visit", "student activities", "sisc"]):
        return "Internships / Industrial visits / Student activities / SISC matters"

    if contains_any(text, ["admin block", "it admin block"]) and contains_any(text, ["network", "wifi", "internet", "lan", "wan"]):
        return "Mostly Network Issues"

    if confidence > 0.75:
        return ml_pred

    return ml_pred

# =============================================
# 🎯 Department-ComplaintType-Role Mapping
# =============================================
ROLE_MAP = {
    "Library": {
        "Wi-Fi Complaints": "IT Assistant – AB-IV (Mr. Jawad)",
        "Capacity Issues": "Higher Management",
        "Security, AC, Books, and Other Issues related to Library": "Deputy Chief Librarian (Mr. Naveed)",
        "__default__": "Deputy Chief Librarian (Mr. Naveed)",
    },
    "IT – AB I": {
        "Computers, Projectors, Wi-Fi, Student Issues": "IT Assistant (Mr. Arshad Ali)",
        "Wi-Fi Complaints": "IT Assistant (Mr. Arshad Ali)",
        "AC / Electrical / Furniture / Classroom": "IT Assistant (Mr. Arshad Ali)",
        "__default__": "IT Assistant (Mr. Arshad Ali)",
    },
    "IT – AB II": {
        "Computers, Projectors, Wi-Fi, Student Issues": "IT Assistant (Mr. Abdul Jabbar)",
        "Wi-Fi Complaints": "IT Assistant (Mr. Abdul Jabbar)",
        "AC / Electrical / Furniture / Classroom": "IT Assistant (Mr. Abdul Jabbar)",
        "__default__": "IT Assistant (Mr. Abdul Jabbar)",
    },
    "IT – AB III": {
        "Computers, Projectors, Wi-Fi, Student Issues": "IT Assistant (Mr. Faheem Gul)",
        "Wi-Fi Complaints": "IT Assistant (Mr. Faheem Gul)",
        "AC / Electrical / Furniture / Classroom": "IT Assistant (Mr. Faheem Gul)",
        "__default__": "IT Assistant (Mr. Faheem Gul)",
    },
    "IT – AB IV": {
        "Wi-Fi Complaints": "IT Assistant – AB-IV (Mr. Jawad)",
        "Computers, Projectors, Wi-Fi, Student Issues": "IT Assistant – AB-IV (Mr. Jawad)",
        "AC / Electrical / Furniture / Classroom": "IT Assistant – AB-IV (Mr. Jawad)",
        "__default__": "IT Assistant – AB-IV (Mr. Jawad)",
    },
    "IT – AB V": {
        "Computers, Projectors, Wi-Fi, Student Issues": "IT Assistant – AB-V (Mr. Sharjeel)",
        "Wi-Fi Complaints": "IT Assistant – AB-V (Mr. Sharjeel)",
        "AC / Electrical / Furniture / Classroom": "IT Assistant – AB-V (Mr. Sharjeel)",
        "__default__": "IT Assistant – AB-V (Mr. Sharjeel)",
    },
    "IT – Admin Block": {
        "Mostly Network Issues": "IT Assistant",
        "Internet / LAN / WAN": "IT Assistant",
        "__default__": "IT Assistant",
    },
    "ICT Software (CMS Section)": {
        "Student / Faculty Queries": "CMS Team",
        "Grades / Enrollment / Attendance / Withdraw / Password Reset": "CMS Team",
        "Portal corrections": "CMS Team",
        "__default__": "CMS Team",
    },
    "ICT Software (LMS Section)": {
        "Course Creation": "LMS Administration",
        "Student Enrollment in Courses": "LMS Administration",
        "LMS Access / Password Reset": "LMS Administration",
        "__default__": "LMS Administration",
    },
    "Maintenance": {
        "AC / Electrical / Furniture / Classroom": "Program Officer",
        "__default__": "Program Officer",
    },
    "Admission": {
        "ID card issues": "Administration",
        "Portal corrections": "Administration",
        "Admission Application Issues": "Administration",
        "__default__": "Administration",
    },
    "Examination": {
        "CMS Result Issues": "Mr. Hassnain – Assistant Controller",
        "Result Issues": "Mr. Hassnain – Assistant Controller",
        "Exam Schedules / Course Conflicts": "Mr. Haseebullah – Additional Controller",
        "Degree / Transcript Issues": "Mr. Asadullah – Additional Controller",
        "__default__": "Mr. Hassnain – Assistant Controller",
    },
    "ICT Networking": {
        "Internet / LAN / WAN": "Network Admin",
        "Software Installation Requests": "Network Admin",
        "Wi-Fi Complaints": "Network Admin",
        "__default__": "Network Admin",
    },
    "Transportation": {
        "Lost Items / Route clashes / Pick-drop issues": "Head of Transport (Deputy Registrar)",
        "__default__": "Head of Transport (Deputy Registrar)",
    },
    "Security": {
        "ID card verification / Guard behavior / Visitor entry / Harassment": "Security Officer",
        "__default__": "Security Officer",
    },
    "CDC (Students' Affairs)": {
        "Internships / Industrial visits / Student activities / SISC matters": "Assistant Manager – Student Affairs (CDC)",
        "__default__": "Assistant Manager – Student Affairs (CDC)",
    },
    "Higher Management": {
        "Capacity Issues": "Higher Management",
        "__default__": "Higher Management",
    },
}

def get_role(department, complaint_type):
    """Get assigned role based on department and complaint type"""
    dept_map = ROLE_MAP.get(department, {})
    if not dept_map:
        return "Unassigned"

    # Try exact match first
    if complaint_type in dept_map:
        return dept_map[complaint_type]

    # Department-level fallback
    if "__default__" in dept_map:
        return dept_map["__default__"]

    return "Unassigned"

# =============================================
# 🎯 Main Prediction Function
# =============================================
def predict_complaint(text, embedding_model, model, label_encoders, index, df, confidence_threshold=0.6, unknown_threshold=0.35):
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

    # Enforce matrix scope: unsupported complaints must remain unassigned.
    if not is_supported_complaint(clean):
        return {
            'ComplaintType': 'Unassigned',
            'Department': 'Unassigned',
            'AssignedRole': 'Unassigned',
            'Urgency': 'Unassigned',
            'is_unknown': True,
            'message': 'This complaint will be assigned to the responsible department soon. Our team will review and route it appropriately.'
        }
    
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

    # Special routing for Library complaints so they appear in operational dashboards.
    if final_dept == "Library":
        if final_ctype == "Wi-Fi Complaints":
            final_dept = "IT – AB IV"
        elif final_ctype == "Capacity Issues":
            final_dept = "Higher Management"

    # Get role based on final department and complaint type
    final_role = get_role(final_dept, final_ctype)

    if final_role == "Unassigned":
        return {
            'ComplaintType': 'Unassigned',
            'Department': 'Unassigned',
            'AssignedRole': 'Unassigned',
            'Urgency': 'Unassigned',
            'is_unknown': True,
            'message': 'This complaint will be assigned to the responsible department soon. Our team will review and route it appropriately.'
        }
    
    return {
        'ComplaintType': final_ctype,
        'Department': final_dept,
        'AssignedRole': final_role,
        'Urgency': predictions['Urgency'],
        'is_unknown': False
    }

# =============================================
# 🎯 Main Entry Point
# =============================================
def main():
    """Main function to process complaint and return prediction"""
    try:
        # Read complaint description from command line argument
        if len(sys.argv) < 2:
            print(json.dumps({"error": "No complaint text provided"}))
            sys.exit(1)
        
        complaint_text = sys.argv[1]
        
        # Initialize models (this will be slow on first run but can be cached in production)
        embedding_model, model, label_encoders, index, df = initialize_models()
        
        # Make prediction
        result = predict_complaint(complaint_text, embedding_model, model, label_encoders, index, df)
        
        # Output as JSON
        print(json.dumps(result))
        
    except Exception as e:
        print(json.dumps({"error": str(e)}))
        sys.exit(1)

# =============================================
# 🌐 Flask Server Mode (Pre-loaded Models)
# =============================================
def start_flask_server():
    """Start Flask server with pre-loaded models"""
    from flask import Flask, request, jsonify
    from flask_cors import CORS
    
    app = Flask(__name__)
    CORS(app)
    
    # Pre-load models at startup
    print("🔥 Loading AI models at startup...")
    global embedding_model, model, label_encoders, index, df
    embedding_model, model, label_encoders, index, df = initialize_models()
    print("✅ Models loaded successfully!")
    
    @app.route('/health', methods=['GET'])
    def health_check():
        return jsonify({"status": "healthy", "models_loaded": True})
    
    @app.route('/predict', methods=['POST'])
    def predict():
        try:
            data = request.get_json()
            complaint_text = data.get('description', '')
            
            if not complaint_text:
                return jsonify({"error": "No complaint text provided"}), 400
            
            result = predict_complaint(complaint_text, embedding_model, model, label_encoders, index, df)
            return jsonify(result)
            
        except Exception as e:
            return jsonify({"error": str(e)}), 500
    
    print("🚀 Starting Flask AI Server on port 8000...")
    app.run(host='0.0.0.0', port=8000, debug=False)

if __name__ == "__main__":
    # Check if Flask server mode is requested
    if len(sys.argv) > 1 and sys.argv[1] == "--server":
        start_flask_server()
    else:
        main()
