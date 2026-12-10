from flask import Flask, request, jsonify
from flask_cors import CORS
from sqlalchemy.exc import IntegrityError
from config import Config
from models import Student, db
import os
import re

# ==========================================
# APPLICATION INITIALIZATION
# ==========================================

app = Flask(__name__)

app.config.from_object(Config)

# Create instance folder if it does not exist
os.makedirs(app.instance_path, exist_ok=True)

# ==========================================
# CORS CONFIGURATION
# ==========================================
# Browsers send the Origin header with https:// for deployed sites,
# so every origin below must start with https:// (http:// only for localhost).

ALLOWED_ORIGINS = [
    # Local development (Vite)
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    # Production frontend on Vercel
    "https://student-records-management-1qxs.vercel.app",
    # Any Vercel deployment/preview URL of the same project, for example:
    # https://student-records-management-1qxs-o5usu4cbd-bishop5.vercel.app
    re.compile(
        r"^https://student-records-management-1qxs-[a-z0-9]+-bishop5\.vercel\.app$"
    ),
]

# Optional extra origin (for example a custom domain) set in Render
extra_origin = os.environ.get("FRONTEND_URL")

if extra_origin:
    ALLOWED_ORIGINS.append(extra_origin.rstrip("/"))

# Enable CORS for the React frontend
CORS(
    app,
    resources={
        r"/api/*": {
            "origins": ALLOWED_ORIGINS,
            "methods": ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
            "allow_headers": ["Content-Type", "Authorization"],
        }
    }
)

# Initialize SQLAlchemy
db.init_app(app)

# ==========================================
# DATABASE INITIALIZATION
# ==========================================

with app.app_context():
    db.create_all()

# ==========================================
# VALIDATION FUNCTION
# ==========================================

def validate_student(data):

    required_fields = [
        "student_id",
        "first_name",
        "last_name",
        "gender",
        "email",
        "department",
        "programme",
        "phone",
        "year_of_study"
    ]

    # Check that request data is a JSON object
    if not isinstance(data, dict):
        return False, "Request body must be a JSON object."

    # Check required fields
    for field in required_fields:

        value = data.get(field)

        if field == "year_of_study":
            if value is None or isinstance(value, bool):
                return False, "Year of study is required."
        elif not isinstance(value, str) or not value.strip():
            return False, f"{field} is required."

    # Validate email
    email = data["email"].strip()

    email_pattern = r"^[^@\s]+@[^@\s]+\.[^@\s]+$"

    if not re.match(email_pattern, email):
        return False, "Please enter a valid email address."

    # Validate gender
    allowed_genders = ["Male", "Female", "Other"]

    if data["gender"].strip() not in allowed_genders:
        return False, "Gender must be Male, Female or Other."

    # Validate year of study
    try:
        year = int(data["year_of_study"])

        if year < 1 or year > 5:
            return False, "Year of study must be between 1 and 5."

    except (ValueError, TypeError):
        return False, "Year of study must be a valid number."

    # Validate text field lengths
    field_limits = {
        "student_id": 30,
        "first_name": 100,
        "last_name": 100,
        "gender": 20,
        "email": 120,
        "phone": 30,
        "department": 100,
        "programme": 100
    }

    for field, limit in field_limits.items():

        if len(data[field].strip()) > limit:
            return False, f"{field} cannot exceed {limit} characters."

    return True, "Student data is valid."

# ==========================================
# HELPER FUNCTION: GET STUDENT DATA
# ==========================================

def get_student_data(data):

    return {
        "student_id": data["student_id"].strip(),
        "first_name": data["first_name"].strip(),
        "last_name": data["last_name"].strip(),
        "gender": data["gender"].strip(),
        "email": data["email"].strip().lower(),
        "phone": data["phone"].strip(),
        "department": data["department"].strip(),
        "programme": data["programme"].strip(),
        "year_of_study": int(data["year_of_study"])
    }

# ==========================================
# HOME ROUTE
# ==========================================

@app.route("/", methods=["GET"])
def home():

    return jsonify({
        "message": "Student Information System API",
        "status": "Running",
        "endpoints": {
            "get_students": "GET /api/students",
            "get_student": "GET /api/students/<id>",
            "create_student": "POST /api/students",
            "update_student": "PUT /api/students/<id>",
            "delete_student": "DELETE /api/students/<id>"
        }
    }), 200

# ==========================================
# GET ALL STUDENTS
# ==========================================

@app.route("/api/students", methods=["GET"])
def get_students():

    try:

        students = Student.query.order_by(
            Student.id.desc()
        ).all()

        return jsonify([
            student.to_dict()
            for student in students
        ]), 200

    except Exception:
        app.logger.exception("Error retrieving students")

        return jsonify({
            "message": "Failed to retrieve student records."
        }), 500

# ==========================================
# GET ONE STUDENT
# ==========================================

@app.route("/api/students/<int:student_id>", methods=["GET"])
def get_student(student_id):

    student = db.session.get(Student, student_id)

    if student is None:

        return jsonify({
            "message": "Student not found."
        }), 404

    return jsonify(student.to_dict()), 200

# ==========================================
# CREATE NEW STUDENT
# ==========================================

@app.route("/api/students", methods=["POST"])
def create_student():

    data = request.get_json(silent=True)

    # Validate incoming data
    is_valid, message = validate_student(data)

    if not is_valid:

        return jsonify({
            "message": message
        }), 400

    student_data = get_student_data(data)

    try:

        # Check duplicate student ID
        existing_student = Student.query.filter_by(
            student_id=student_data["student_id"]
        ).first()

        if existing_student:

            return jsonify({
                "message": "Student ID already exists."
            }), 409

        # Check duplicate email
        existing_email = Student.query.filter_by(
            email=student_data["email"]
        ).first()

        if existing_email:

            return jsonify({
                "message": "Email address already exists."
            }), 409

        # Create student object
        new_student = Student(**student_data)

        # Save to database
        db.session.add(new_student)
        db.session.commit()

        return jsonify({
            "message": "Student registered successfully.",
            "student": new_student.to_dict()
        }), 201

    except IntegrityError:

        db.session.rollback()

        return jsonify({
            "message": "Student ID or email already exists."
        }), 409

    except Exception:

        db.session.rollback()
        app.logger.exception("Error creating student")

        return jsonify({
            "message": "An error occurred while registering the student."
        }), 500

# ==========================================
# UPDATE EXISTING STUDENT
# ==========================================

@app.route("/api/students/<int:student_id>", methods=["PUT"])
def update_student(student_id):

    # Find student
    student = db.session.get(Student, student_id)

    if student is None:

        return jsonify({
            "message": "Student not found."
        }), 404

    data = request.get_json(silent=True)

    # Validate incoming data
    is_valid, message = validate_student(data)

    if not is_valid:

        return jsonify({
            "message": message
        }), 400

    student_data = get_student_data(data)

    try:

        # Check whether another student uses this ID
        duplicate_id = Student.query.filter(
            Student.student_id == student_data["student_id"],
            Student.id != student_id
        ).first()

        if duplicate_id:

            return jsonify({
                "message": "Student ID already belongs to another student."
            }), 409

        # Check whether another student uses this email
        duplicate_email = Student.query.filter(
            Student.email == student_data["email"],
            Student.id != student_id
        ).first()

        if duplicate_email:

            return jsonify({
                "message": "Email already belongs to another student."
            }), 409

        # Update student information
        for field, value in student_data.items():

            setattr(student, field, value)

        db.session.commit()

        return jsonify({
            "message": "Student updated successfully.",
            "student": student.to_dict()
        }), 200

    except IntegrityError:

        db.session.rollback()

        return jsonify({
            "message": "Student ID or email already exists."
        }), 409

    except Exception:

        db.session.rollback()
        app.logger.exception("Error updating student")

        return jsonify({
            "message": "An error occurred while updating the student."
        }), 500

# ==========================================
# DELETE STUDENT
# ==========================================

@app.route("/api/students/<int:student_id>", methods=["DELETE"])
def delete_student(student_id):

    student = db.session.get(Student, student_id)

    if student is None:

        return jsonify({
            "message": "Student not found."
        }), 404

    try:

        db.session.delete(student)

        db.session.commit()

        return jsonify({
            "message": "Student deleted successfully.",
            "id": student_id
        }), 200

    except Exception:

        db.session.rollback()
        app.logger.exception("Error deleting student")

        return jsonify({
            "message": "An error occurred while deleting the student."
        }), 500

# ==========================================
# ERROR HANDLERS
# ==========================================

@app.errorhandler(404)
def not_found(error):

    return jsonify({
        "message": "The requested resource was not found."
    }), 404

@app.errorhandler(405)
def method_not_allowed(error):

    return jsonify({
        "message": "The requested HTTP method is not allowed."
    }), 405

@app.errorhandler(500)
def internal_server_error(error):

    return jsonify({
        "message": "Internal server error."
    }), 500

# ==========================================
# RUN APPLICATION
# ==========================================

if __name__ == "__main__":

    app.run(
        host="127.0.0.1",
        port=5000,
        debug=True
    )
