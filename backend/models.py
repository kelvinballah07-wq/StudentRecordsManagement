
from flask_sqlalchemy import SQLAlchemy
from datetime import datetime

db = SQLAlchemy()

class Student(db.Model):

    __tablename__ = "students"

    # Primary key
    id = db.Column(
        db.Integer,
        primary_key=True
    )

    # Student identification
    student_id = db.Column(
        db.String(30),
        unique=True,
        nullable=False
    )

    # Personal information
    first_name = db.Column(
        db.String(100),
        nullable=False
    )

    last_name = db.Column(
        db.String(100),
        nullable=False
    )

    gender = db.Column(
        db.String(20),
        nullable=False
    )

    email = db.Column(
        db.String(120),
        unique=True,
        nullable=False
    )

    phone = db.Column(
        db.String(30),
        nullable=False
    )

    # Academic information
    department = db.Column(
        db.String(100),
        nullable=False
    )

    programme = db.Column(
        db.String(100),
        nullable=False
    )

    year_of_study = db.Column(
        db.Integer,
        nullable=False
    )

    # Registration date
    created_at = db.Column(
        db.DateTime,
        default=datetime.utcnow,
        nullable=False
    )

    updated_at = db.Column(
        db.DateTime,
        default=datetime.utcnow,
        onupdate=datetime.utcnow,
        nullable=False
    )

    # Convert student object into JSON
    def to_dict(self):

        return {
            "id": self.id,
            "student_id": self.student_id,
            "first_name": self.first_name,
            "last_name": self.last_name,
            "gender": self.gender,
            "email": self.email,
            "phone": self.phone,
            "department": self.department,
            "programme": self.programme,
            "year_of_study": self.year_of_study,
            "created_at": self.created_at.isoformat(),
            "updated_at": self.updated_at.isoformat()
        }

    def __repr__(self):

        return (
            f"<Student {self.student_id}: "
            f"{self.first_name} {self.last_name}>"
        )