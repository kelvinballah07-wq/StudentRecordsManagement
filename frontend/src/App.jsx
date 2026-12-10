import { useEffect, useMemo, useState } from "react";

import {
  Users,
  UserRound,
  GraduationCap,
  Building2,
  Search,
  Plus,
  Pencil,
  Trash2,
  X,
  BookOpen,
  LayoutDashboard,
} from "lucide-react";

import "./App.css";

// =====================================
// API CONFIGURATION
// =====================================
// VITE_API_URL must be the backend ROOT only, for example:
//   https://studentrecordsmanagement.onrender.com
// (no trailing slash, no /api at the end)
const BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

const API_URL = `${BASE_URL}/api/students`;

// Reads a JSON response safely (some responses can be empty or not JSON)
const readJson = async (response) => {
  try {
    return await response.json();
  } catch {
    return {};
  }
};

// EMPTY STUDENT FORM
const emptyForm = {
  student_id: "",
  first_name: "",
  last_name: "",
  gender: "",
  email: "",
  department: "",
  programme: "",
  phone: "",
  year_of_study: 1,
};

function App() {
  // APPLICATION STATE
  const [students, setStudents] = useState([]);
  const [form, setForm] = useState({ ...emptyForm });

  const [activePage, setActivePage] = useState("dashboard");

  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);

  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // =====================================
  // FETCH STUDENTS FROM FLASK BACKEND
  // =====================================

  const fetchStudents = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(API_URL);

      if (!response.ok) {
        throw new Error("Failed to retrieve student records.");
      }

      const data = await readJson(response);

      setStudents(
        Array.isArray(data) ? data : data.students || []
      );

    } catch (err) {
      setError(
        err.message || "Unable to connect to the backend server."
      );
    } finally {
      setLoading(false);
    }
  };

  // LOAD STUDENTS WHEN APPLICATION STARTS
  useEffect(() => {
    fetchStudents();
  }, []);

  // =====================================
  // DASHBOARD STATISTICS
  // =====================================

  const totalStudents = students.length;

  const maleStudents = students.filter(
    (student) =>
      student.gender?.toLowerCase() === "male"
  ).length;

  const femaleStudents = students.filter(
    (student) =>
      student.gender?.toLowerCase() === "female"
  ).length;

  const totalDepartments = new Set(
    students
      .map((student) => student.department)
      .filter(Boolean)
  ).size;

  // =====================================
  // SEARCH STUDENTS AND ACADEMIC RECORDS
  // =====================================

  const filteredStudents = useMemo(() => {
    const query = search.toLowerCase().trim();

    return students.filter((student) => {
      const searchableData = [
        student.student_id,
        student.first_name,
        student.last_name,
        student.gender,
        student.email,
        student.phone,
        student.department,
        student.programme,
        student.year_of_study,
      ]
        .join(" ")
        .toLowerCase();

      return searchableData.includes(query);
    });
  }, [students, search]);

  // =====================================
  // NAVIGATION
  // =====================================

  const navigateTo = (page) => {
    setActivePage(page);
    setSearch("");
    setError("");
  };

  // =====================================
  // OPEN ADD STUDENT FORM
  // =====================================

  const handleAdd = () => {
    setForm({ ...emptyForm });
    setEditingId(null);
    setShowForm(true);
    setError("");
  };

  // =====================================
  // OPEN EDIT STUDENT FORM
  // =====================================

  const handleEdit = (student) => {
    setForm({
      student_id: student.student_id || "",
      first_name: student.first_name || "",
      last_name: student.last_name || "",
      gender: student.gender || "",
      email: student.email || "",
      department: student.department || "",
      programme: student.programme || "",
      phone: student.phone || "",
      year_of_study: student.year_of_study || 1,
    });

    setEditingId(student.id);
    setActivePage("students");
    setShowForm(true);
    setError("");
  };

  // =====================================
  // HANDLE FORM INPUT CHANGES
  // =====================================

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]:
        name === "year_of_study"
          ? Number(value)
          : value,
    }));
  };

  // =====================================
  // CREATE AND UPDATE STUDENT
  // =====================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (saving) return;

    try {
      setSaving(true);
      setError("");

      const url = editingId
        ? `${API_URL}/${editingId}`
        : API_URL;

      const response = await fetch(url, {
        method: editingId ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(form),
      });

      const result = await readJson(response);

      if (!response.ok) {
        throw new Error(
          result.message || "Unable to save student."
        );
      }

      // CLOSE FORM
      setShowForm(false);
      setForm({ ...emptyForm });
      setEditingId(null);

      // REFRESH RECORDS
      await fetchStudents();

      setActivePage("students");

    } catch (err) {
      setError(
        err.message || "An error occurred while saving the student."
      );
    } finally {
      setSaving(false);
    }
  };

  // =====================================
  // DELETE STUDENT
  // =====================================

  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this student?"
    );

    if (!confirmed) return;

    try {
      setError("");

      const response = await fetch(`${API_URL}/${id}`, {
        method: "DELETE",
      });

      const result = await readJson(response);

      if (!response.ok) {
        throw new Error(
          result.message || "Unable to delete student."
        );
      }

      await fetchStudents();

    } catch (err) {
      setError(
        err.message || "An error occurred while deleting the student."
      );
    }
  };

  // =====================================
  // CLOSE STUDENT FORM
  // =====================================

  const handleCloseForm = () => {
    setShowForm(false);
    setForm({ ...emptyForm });
    setEditingId(null);
    setError("");
  };

  // =====================================
  // PAGE TITLE
  // =====================================

  const pageTitle = {
    dashboard: "Dashboard",
    students: "Student Management",
    academic: "Academic Records",
  };

  const pageDescription = {
    dashboard: "Manage and monitor student information.",
    students: "Register, view, update and manage students.",
    academic: "View student academic information and programmes.",
  };

  // =====================================
  // APPLICATION UI
  // =====================================

  return (
    <div className="app">

      {/* =================================
          SIDEBAR
      ================================= */}

      <aside className="sidebar">

        <div className="brand">

          <GraduationCap size={32} />

          <div>
            <h2>StudentHub</h2>
            <span>Management System</span>
          </div>

        </div>

        {/* NAVIGATION MENU */}

        <nav>

          <button
            type="button"
            className={`nav-link ${
              activePage === "dashboard" ? "active" : ""
            }`}
            onClick={() => navigateTo("dashboard")}
          >
            <LayoutDashboard size={19} />
            Dashboard
          </button>

          <button
            type="button"
            className={`nav-link ${
              activePage === "students" ? "active" : ""
            }`}
            onClick={() => navigateTo("students")}
          >
            <Users size={19} />
            Students
          </button>

          <button
            type="button"
            className={`nav-link ${
              activePage === "academic" ? "active" : ""
            }`}
            onClick={() => navigateTo("academic")}
          >
            <BookOpen size={19} />
            Academic Records
          </button>

        </nav>

        {/* SIDEBAR FOOTER */}

        <div className="sidebar-footer">
          <p>Student Information System</p>
          <small>Version 1.0.0</small>
        </div>

      </aside>

      {/* =================================
          MAIN CONTENT
      ================================= */}

      <main className="main-content">

        {/* TOP HEADER */}

        <header className="topbar">

          <div>
            <h1>{pageTitle[activePage]}</h1>
            <p>{pageDescription[activePage]}</p>
          </div>

          {/* ADD BUTTON */}

          {(activePage === "dashboard" ||
            activePage === "students") && (
            <button
              type="button"
              className="add-btn"
              onClick={handleAdd}
            >
              <Plus size={18} />
              Add Student
            </button>
          )}

        </header>

        {/* ERROR MESSAGE */}

        {error && (
          <div className="error-message">

            <span>{error}</span>

            <button
              type="button"
              onClick={() => setError("")}
            >
              <X size={16} />
            </button>

          </div>
        )}

        {/* =================================
            DASHBOARD PAGE
        ================================= */}

        {activePage === "dashboard" && (

          <>

            {/* STATISTICS */}

            <section className="stats-grid">

              <div className="stat-card">

                <div className="stat-icon blue">
                  <Users />
                </div>

                <div>
                  <p>Total Students</p>
                  <h2>{totalStudents}</h2>
                </div>

              </div>

              <div className="stat-card">

                <div className="stat-icon green">
                  <UserRound />
                </div>

                <div>
                  <p>Male Students</p>
                  <h2>{maleStudents}</h2>
                </div>

              </div>

              <div className="stat-card">

                <div className="stat-icon purple">
                  <GraduationCap />
                </div>

                <div>
                  <p>Female Students</p>
                  <h2>{femaleStudents}</h2>
                </div>

              </div>

              <div className="stat-card">

                <div className="stat-icon orange">
                  <Building2 />
                </div>

                <div>
                  <p>Departments</p>
                  <h2>{totalDepartments}</h2>
                </div>

              </div>

            </section>

            {/* DASHBOARD OVERVIEW */}

            <section className="table-section">

              <div className="table-header">

                <div>
                  <h2>Student Overview</h2>
                  <p>Recently registered students.</p>
                </div>

                <button
                  type="button"
                  className="view-all-btn"
                  onClick={() => navigateTo("students")}
                >
                  View All Students
                </button>

              </div>

              <div className="table-container">

                <table>

                  <thead>
                    <tr>
                      <th>Student ID</th>
                      <th>Student Name</th>
                      <th>Gender</th>
                      <th>Department</th>
                      <th>Programme</th>
                      <th>Year</th>
                    </tr>
                  </thead>

                  <tbody>

                    {loading ? (

                      <tr>
                        <td colSpan="6" className="empty-state">
                          Loading students...
                        </td>
                      </tr>

                    ) : students.length === 0 ? (

                      <tr>
                        <td colSpan="6" className="empty-state">
                          No student records available.
                        </td>
                      </tr>

                    ) : (

                      students.slice(0, 5).map((student) => (

                        <tr key={student.id}>

                          <td className="student-id">
                            {student.student_id}
                          </td>

                          <td className="student-name">
                            {student.first_name} {student.last_name}
                          </td>

                          <td>{student.gender}</td>

                          <td>{student.department}</td>

                          <td>{student.programme}</td>

                          <td>{student.year_of_study}</td>

                        </tr>

                      ))

                    )}

                  </tbody>

                </table>

              </div>

              <div className="table-footer">
                Showing {Math.min(students.length, 5)} of{" "}
                {totalStudents} students
              </div>

            </section>

          </>

        )}

        {/* =================================
            STUDENTS PAGE
        ================================= */}

        {activePage === "students" && (

          <section className="table-section">

            <div className="table-header">

              <div>
                <h2>Student Records</h2>
                <p>View and manage registered students.</p>
              </div>

              {/* SEARCH */}

              <div className="search-box">

                <Search size={18} />

                <input
                  type="text"
                  placeholder="Search students..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />

              </div>

            </div>

            {/* STUDENT TABLE */}

            <div className="table-container">

              <table>

                <thead>
                  <tr>
                    <th>Student ID</th>
                    <th>Student Name</th>
                    <th>Gender</th>
                    <th>Email</th>
                    <th>Department</th>
                    <th>Programme</th>
                    <th>Year</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>

                  {loading ? (

                    <tr>
                      <td colSpan="8" className="empty-state">
                        Loading students...
                      </td>
                    </tr>

                  ) : filteredStudents.length === 0 ? (

                    <tr>
                      <td colSpan="8" className="empty-state">
                        No student records found.
                      </td>
                    </tr>

                  ) : (

                    filteredStudents.map((student) => (

                      <tr key={student.id}>

                        <td className="student-id">
                          {student.student_id}
                        </td>

                        <td className="student-name">
                          {student.first_name} {student.last_name}
                        </td>

                        <td>{student.gender}</td>

                        <td>{student.email}</td>

                        <td>{student.department}</td>

                        <td>{student.programme}</td>

                        <td>{student.year_of_study}</td>

                        <td>

                          <div className="action-buttons">

                            {/* EDIT */}

                            <button
                              type="button"
                              className="edit-btn"
                              title="Edit student"
                              onClick={() => handleEdit(student)}
                            >
                              <Pencil size={16} />
                            </button>

                            {/* DELETE */}

                            <button
                              type="button"
                              className="delete-btn"
                              title="Delete student"
                              onClick={() => handleDelete(student.id)}
                            >
                              <Trash2 size={16} />
                            </button>

                          </div>

                        </td>

                      </tr>

                    ))

                  )}

                </tbody>

              </table>

            </div>

            {/* TABLE FOOTER */}

            <div className="table-footer">
              Showing {filteredStudents.length} of{" "}
              {totalStudents} students
            </div>

          </section>

        )}

        {/* =================================
            ACADEMIC RECORDS PAGE
        ================================= */}

        {activePage === "academic" && (

          <section className="table-section">

            <div className="table-header">

              <div>
                <h2>Academic Records</h2>
                <p>
                  Academic information for all registered students.
                </p>
              </div>

              {/* SEARCH */}

              <div className="search-box">

                <Search size={18} />

                <input
                  type="text"
                  placeholder="Search academic records..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />

              </div>

            </div>

            {/* ACADEMIC RECORDS TABLE */}

            <div className="table-container">

              <table>

                <thead>
                  <tr>
                    <th>Student ID</th>
                    <th>Student Name</th>
                    <th>Department</th>
                    <th>Programme</th>
                    <th>Year of Study</th>
                  </tr>
                </thead>

                <tbody>

                  {loading ? (

                    <tr>
                      <td colSpan="5" className="empty-state">
                        Loading academic records...
                      </td>
                    </tr>

                  ) : filteredStudents.length === 0 ? (

                    <tr>
                      <td colSpan="5" className="empty-state">
                        No academic records found.
                      </td>
                    </tr>

                  ) : (

                    filteredStudents.map((student) => (

                      <tr key={student.id}>

                        <td className="student-id">
                          {student.student_id}
                        </td>

                        <td className="student-name">
                          {student.first_name} {student.last_name}
                        </td>

                        <td>{student.department}</td>

                        <td>{student.programme}</td>

                        <td>
                          <span className="year-badge">
                            Year {student.year_of_study}
                          </span>
                        </td>

                      </tr>

                    ))

                  )}

                </tbody>

              </table>

            </div>

            <div className="table-footer">
              Showing {filteredStudents.length} of{" "}
              {totalStudents} academic records
            </div>

          </section>

        )}

        {/* =================================
            ADD / EDIT STUDENT MODAL
        ================================= */}

        {showForm && (

          <div className="modal-overlay">

            <div className="modal">

              {/* MODAL HEADER */}

              <div className="modal-header">

                <div>

                  <h2>
                    {editingId
                      ? "Update Student"
                      : "Register Student"}
                  </h2>

                  <p>
                    Enter the student's information below.
                  </p>

                </div>

                <button
                  type="button"
                  className="close-btn"
                  onClick={handleCloseForm}
                >
                  <X />
                </button>

              </div>

              {/* STUDENT FORM */}

              <form onSubmit={handleSubmit}>

                <div className="form-grid">

                  {/* STUDENT ID */}

                  <div className="form-group">

                    <label>Student ID</label>

                    <input
                      type="text"
                      name="student_id"
                      value={form.student_id}
                      onChange={handleChange}
                      placeholder="e.g. 2026/001"
                      required
                    />

                  </div>

                  {/* FIRST NAME */}

                  <div className="form-group">

                    <label>First Name</label>

                    <input
                      type="text"
                      name="first_name"
                      value={form.first_name}
                      onChange={handleChange}
                      placeholder="Enter first name"
                      required
                    />

                  </div>

                  {/* LAST NAME */}

                  <div className="form-group">

                    <label>Last Name</label>

                    <input
                      type="text"
                      name="last_name"
                      value={form.last_name}
                      onChange={handleChange}
                      placeholder="Enter last name"
                      required
                    />

                  </div>

                  {/* GENDER */}

                  <div className="form-group">

                    <label>Gender</label>

                    <select
                      name="gender"
                      value={form.gender}
                      onChange={handleChange}
                      required
                    >
                      <option value="">Select Gender</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>

                  </div>

                  {/* EMAIL */}

                  <div className="form-group">

                    <label>Email</label>

                    <input
                      type="email"
                      name="email"
                      value={form.email}
                      onChange={handleChange}
                      placeholder="student@example.com"
                      required
                    />

                  </div>

                  {/* PHONE */}

                  <div className="form-group">

                    <label>Phone</label>

                    <input
                      type="tel"
                      name="phone"
                      value={form.phone}
                      onChange={handleChange}
                      placeholder="Enter phone number"
                      required
                    />

                  </div>

                  {/* DEPARTMENT */}

                  <div className="form-group">

                    <label>Department</label>

                    <input
                      type="text"
                      name="department"
                      value={form.department}
                      onChange={handleChange}
                      placeholder="e.g. Computing"
                      required
                    />

                  </div>

                  {/* PROGRAMME */}

                  <div className="form-group">

                    <label>Programme</label>

                    <input
                      type="text"
                      name="programme"
                      value={form.programme}
                      onChange={handleChange}
                      placeholder="e.g. Software Engineering"
                      required
                    />

                  </div>

                  {/* YEAR OF STUDY */}

                  <div className="form-group">

                    <label>Year of Study</label>

                    <select
                      name="year_of_study"
                      value={form.year_of_study}
                      onChange={handleChange}
                      required
                    >
                      <option value={1}>Year 1</option>
                      <option value={2}>Year 2</option>
                      <option value={3}>Year 3</option>
                      <option value={4}>Year 4</option>
                      <option value={5}>Year 5</option>
                    </select>

                  </div>

                </div>

                {/* FORM ACTIONS */}

                <div className="modal-actions">

                  <button
                    type="button"
                    className="cancel-btn"
                    onClick={handleCloseForm}
                    disabled={saving}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="save-btn"
                    disabled={saving}
                  >
                    {saving
                      ? "Saving..."
                      : editingId
                        ? "Update Student"
                        : "Save Student"}
                  </button>

                </div>

              </form>

            </div>

          </div>

        )}

      </main>

    </div>
  );
}

export default App;
