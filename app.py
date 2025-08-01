# -*- coding: utf-8 -*-
# --- START OF FILE app (3).py ---

import os
import sqlite3
from flask import Flask, g, request, jsonify, send_from_directory, session, abort
from werkzeug.security import generate_password_hash, check_password_hash
import json
from functools import wraps
# from dotenv import load_dotenv # Optional: Uncomment if using python-dotenv
import csv # Added for CSV import
from io import StringIO # Added for CSV import

# Optional: Load environment variables from a .env file if you use one
# load_dotenv() # Make sure to pip install python-dotenv

app = Flask(__name__)

# --- Configuration ---
# Restore using os.environ.get
SECRET_KEY_FROM_ENV = os.environ.get('FLASK_SECRET_KEY')
DEFAULT_SECRET_KEY = 'dev-secret-key-replace-in-prod' # Keep the default for fallback
app.config['SECRET_KEY'] = SECRET_KEY_FROM_ENV or DEFAULT_SECRET_KEY

# Add diagnostics
print("-" * 40)
if SECRET_KEY_FROM_ENV:
    print("Flask SECRET_KEY: Loaded from environment variable FLASK_SECRET_KEY.")
    # Optional: print('*' * len(SECRET_KEY_FROM_ENV)) # Avoid printing the actual key
else:
    print("Flask SECRET_KEY: Environment variable FLASK_SECRET_KEY not set.")
    print(f"Flask SECRET_KEY: Using default fallback key: '{DEFAULT_SECRET_KEY}'")
    print("WARNING: Default key is insecure for production! Set FLASK_SECRET_KEY environment variable.")

# Correctly interpret boolean environment variable for SESSION_COOKIE_SECURE
SECURE_COOKIE_ENV_VAR = os.environ.get('SESSION_COOKIE_SECURE', 'False')
# Convert string 'True'/'False' (case-insensitive) to boolean
app.config['SESSION_COOKIE_SECURE'] = SECURE_COOKIE_ENV_VAR.lower() == 'true' # Fixed boolean conversion
print(f"Flask SESSION_COOKIE_SECURE: Set to {app.config['SESSION_COOKIE_SECURE']} (based on env var SESSION_COOKIE_SECURE='{SECURE_COOKIE_ENV_VAR}')")
if app.config['SESSION_COOKIE_SECURE']:
    print("INFO: Session cookie will only be sent over HTTPS.")
else:
    print("INFO: Session cookie will be sent over HTTP or HTTPS.")

app.config['SESSION_COOKIE_HTTPONLY'] = True
# Ensure SameSite is set appropriately, 'Lax' is often a better default than 'None' unless cross-site needed
# If using 'None', SESSION_COOKIE_SECURE must be True
app.config['SESSION_COOKIE_SAMESITE'] = 'Lax' # Changed from 'None' as a safer default
if app.config['SESSION_COOKIE_SAMESITE'] == 'None' and not app.config['SESSION_COOKIE_SECURE']:
     print("WARNING: SESSION_COOKIE_SAMESITE='None' requires SESSION_COOKIE_SECURE=True.")
     # You might force it to 'Lax' or abort if this configuration is invalid
     # app.config['SESSION_COOKIE_SAMESITE'] = 'Lax'
print(f"Flask SESSION_COOKIE_HTTPONLY: Set to {app.config['SESSION_COOKIE_HTTPONLY']}")
print(f"Flask SESSION_COOKIE_SAMESITE: Set to {app.config['SESSION_COOKIE_SAMESITE']}")
print("-" * 40)

APP_DIR = os.path.dirname(os.path.abspath(__file__))

# Use Drive if available
DRIVE_DB_PATH = '/content/drive/MyDrive/website/attendance.db'
DATABASE = DRIVE_DB_PATH if os.path.exists('/content/drive/MyDrive') else os.path.join(APP_DIR, 'attendance.db')

# --- Serve Frontend ---
@app.route('/')
def serve_index():
    """Serves the index.html file."""
    print(f"Attempting to serve index.html from directory: {APP_DIR}")
    index_path = os.path.join(APP_DIR, 'index.html')
    if not os.path.isfile(index_path):
         print(f"CRITICAL ERROR: index.html not found at {index_path}")
         # Check if the path is incorrect or if the file is missing
         print(f"Current working directory: {os.getcwd()}")
         print(f"APP_DIR absolute path: {APP_DIR}")
         return "Frontend file not found.", 404
    try:
        return send_from_directory(APP_DIR, 'index.html')
    except Exception as e:
        print(f"Error serving index.html: {e}")
        return "An error occurred while serving the page.", 500

# --- New Route to serve other static files ---
@app.route('/<path:filename>')
def serve_static(filename):
    """Serves other static files like CSS, JS, images if they exist."""
    print(f"Attempting to serve static file: {filename} from directory: {APP_DIR}")
    # Basic security: Deny requests trying to go "up" a directory
    if ".." in filename:
        print(f"Forbidden attempt to access path: {filename}")
        abort(403) # Forbidden
    
    file_path = os.path.join(APP_DIR, filename)
    if not os.path.isfile(file_path):
        print(f"Static file not found: {file_path}")
        # If not found, it might be an API route or a client-side route,
        # so for Single Page Applications, you might redirect to index.html.
        # However, for direct asset requests like .css or .js, a 404 is appropriate.
        # For now, let's be explicit for CSS/JS.
        if filename.endswith(('.css', '.js', '.png', '.jpg', '.jpeg', '.gif', '.ico', '.svg', '.woff', '.woff2', '.ttf', '.eot')):
            abort(404)
        else:
            # For other paths that are not API and not known static files,
            # you might want to serve index.html for client-side routing.
            # This part is optional and depends on your client-side routing strategy.
            # For now, we'll keep it simple and let it 404 if not explicitly an asset.
            print(f"Path '{filename}' not a known static asset, might be client-side route or API. Falling through (will 404 if no API matches).")
            abort(404) # Or return send_from_directory(APP_DIR, 'index.html') for SPA fallback
    try:
        return send_from_directory(APP_DIR, filename)
    except Exception as e:
        print(f"Error serving static file {filename}: {e}")
        abort(500) # Internal Server Error

# --- Database Helper Functions ---
def get_db():
    db = getattr(g, '_database', None)
    if db is None:
        db_path = os.path.join(APP_DIR, DATABASE)
        try:
            db = g._database = sqlite3.connect(db_path)
            db.row_factory = sqlite3.Row
            db.execute("PRAGMA foreign_keys = ON") # Ensure FK constraints are enforced
            print(f"Database connection opened for {db_path}")
        except sqlite3.OperationalError as e:
            print(f"Database connection error: {e}. DB path: {db_path}")
            abort(500, description=f"Database connection error: {e}") 
        except sqlite3.Error as e:
            print(f"Database connection error: {e}. DB path: {db_path}")
            abort(500, description=f"Database connection error: {e}") 
    return db

@app.teardown_appcontext
def close_db(exception=None): 
    db = getattr(g, '_database', None)
    if db is not None:
        db.close()
        print("Database connection closed.")
    if exception:
         print(f"Application context teardown with exception: {exception}")


def init_db():
    """Initializes the database using schema.sql."""
    db_path = os.path.join(APP_DIR, DATABASE)
    schema_path = os.path.join(APP_DIR, 'schema.sql')
    if not os.path.exists(schema_path):
        print(f"ERROR: schema.sql not found at {schema_path}. Cannot initialize database.")
        return

    print(f"Initializing database at {db_path} using {schema_path}")
    conn = None 
    try:
        conn = sqlite3.connect(db_path)
        with open(schema_path, mode='r') as f:
            schema_sql = f.read()
            conn.cursor().executescript(schema_sql)
        conn.commit()
        print("Database initialized successfully.")
    except sqlite3.Error as e:
        print(f"Error initializing database: {e}")
        if conn: conn.rollback() 
    except IOError as e:
         print(f"Error reading schema file {schema_path}: {e}")
    except Exception as e:
        print(f"Unexpected error during database initialization: {e}")
    finally:
        if conn:
            conn.close() 


# --- Authentication Decorator ---
def login_required(f):
    @wraps(f)
    def decorated_function(*args, **kwargs):
        if 'user_id' not in session:
            print("Auth Error: No user_id in session. Access denied.")
            return jsonify({'error': 'Authentication required'}), 401
        try:
            db = get_db()
            user = db.execute("SELECT id FROM users WHERE id = ?", (session['user_id'],)).fetchone()
            if user is None:
                session.clear() 
                print("Auth Error: User ID from session not found in DB. Session cleared.")
                return jsonify({'error': 'Invalid session'}), 401
        except sqlite3.Error as e:
            print(f"Auth Decorator DB Error: {e}")
            return jsonify({'error': 'Database error during authentication check'}), 500
        except Exception as e:
            print(f"Auth Decorator Unexpected Error: {e}")
            return jsonify({'error': 'An unexpected error occurred during authentication check'}), 500
        return f(*args, **kwargs)
    return decorated_function

# --- Authentication API ---
@app.route('/api/auth/signup', methods=['POST'])
def signup():
    print(">>> Reached /api/auth/signup endpoint")
    if not request.is_json:
        return jsonify({"error": "Request must be JSON"}), 415
    data = request.get_json()
    if not data: return jsonify({"error": "Request body cannot be empty JSON"}), 400

    name = data.get('name')
    email = data.get('email')
    password = data.get('password')
    department = data.get('department')
    school_level = data.get('schoolLevel') 

    if not all([name, email, password]): 
        return jsonify({'error': 'Name, email, and password are required'}), 400

    db = get_db()
    cursor = db.cursor()
    try:
        cursor.execute("SELECT id FROM users WHERE email = ?", (email,))
        if cursor.fetchone():
            return jsonify({'error': 'Email already registered'}), 409 

        password_hash = generate_password_hash(password)
        cursor.execute(
            "INSERT INTO users (name, email, password_hash, department, school_level) VALUES (?, ?, ?, ?, ?)",
            (name, email, password_hash, department, school_level)
        )
        db.commit()
        user_id = cursor.lastrowid
        print(f"User created: {user_id} ({email})")
        return jsonify({'message': 'User created successfully', 'user_id': user_id}), 201
    except sqlite3.Error as e:
        db.rollback()
        print(f"Signup DB Error: {e}")
        return jsonify({'error': 'An error occurred during signup', 'details': str(e)}), 500
    except Exception as e:
        db.rollback()
        print(f"Signup Unexpected Error: {e}")
        return jsonify({'error': 'An unexpected error occurred during signup', 'details': str(e)}), 500


@app.route('/api/auth/login', methods=['POST'])
def login():
    print(">>> Reached /api/auth/login endpoint")
    if not request.is_json:
        return jsonify({"error": "Request must be JSON"}), 415
    data = request.get_json()
    if not data: return jsonify({"error": "Request body cannot be empty JSON"}), 400

    email = data.get('email')
    password = data.get('password')

    if not email or not password:
        return jsonify({'error': 'Email and password are required'}), 400

    try:
        db = get_db()
        user = db.execute("SELECT * FROM users WHERE email = ?", (email,)).fetchone()

        if user and check_password_hash(user['password_hash'], password):
            session.clear() 
            session.permanent = True 
            session['user_id'] = user['id']
            session['user_name'] = user['name']
            session['user_email'] = user['email']
            print(f"Login successful: User {user['id']} ({user['email']}), Session created: {dict(session)}")
            return jsonify({
                'message': 'Login successful',
                'user': {
                    'id': user['id'],
                    'name': user['name'],
                    'email': user['email'],
                    'department': user['department'],
                    'schoolLevel': user['school_level'] 
                }
            }), 200
        else:
            print(f"Login failed for email: {email}. Invalid credentials or user not found.")
            return jsonify({'error': 'Invalid email or password'}), 401 
    except sqlite3.Error as e:
        print(f"Login DB Error: {e}")
        return jsonify({'error': 'Database error during login', 'details': str(e)}), 500
    except Exception as e:
        print(f"Login Unexpected Error: {e}")
        return jsonify({'error': 'An unexpected error occurred during login', 'details': str(e)}), 500

@app.route('/api/auth/logout', methods=['POST'])
def logout():
    print(">>> Reached /api/auth/logout endpoint")
    user_id = session.get('user_id')
    session.clear()
    if user_id:
        print(f"Logout successful for user {user_id}: Session cleared.")
    else:
        print("Logout called but no active session found.")
    return jsonify({'message': 'Logout successful'}), 200

@app.route('/api/auth/status', methods=['GET'])
def auth_status():
    print(">>> Reached /api/auth/status endpoint")
    if 'user_id' in session:
        try:
            db = get_db()
            user = db.execute("SELECT id, name, email, department, school_level FROM users WHERE id = ?", (session['user_id'],)).fetchone()
            if user:
                 print(f"Auth Status Check: User {session['user_id']} is logged in.")
                 return jsonify({
                     'isLoggedIn': True,
                     'user': { 'id': user['id'], 'name': user['name'], 'email': user['email'], 'department': user['department'], 'schoolLevel': user['school_level'] }
                 }), 200
            else:
                session.clear()
                print("Auth Status Check: Invalid user_id in session, cleared.")
                return jsonify({'isLoggedIn': False}), 200
        except sqlite3.Error as e:
             print(f"Auth Status DB Error: {e}")
             return jsonify({'isLoggedIn': False, 'error': 'Database error checking status'}), 500
        except Exception as e:
            print(f"Auth Status Unexpected Error: {e}")
            return jsonify({'isLoggedIn': False, 'error': 'Unexpected error checking status'}), 500
    else:
        print("Auth Status Check: No user_id in session.")
        return jsonify({'isLoggedIn': False}), 200

# --- Courses API ---
@app.route('/api/courses', methods=['POST'])
@login_required
def add_course():
    print(">>> Reached POST /api/courses")
    if not request.is_json: return jsonify({"error": "Request must be JSON"}), 415
    new_course = request.get_json()
    if not new_course: return jsonify({"error": "Request body cannot be empty JSON"}), 400

    course_name = new_course.get('course_name')
    course_code = new_course.get('course_code')
    semester = new_course.get('semester') 
    schedule = new_course.get('schedule') 

    if not course_name or not course_code:
        return jsonify({'error': 'Course name and code are required'}), 400

    user_id     = session['user_id']
    
    db = get_db()
    try:
        cursor = db.execute(
            "INSERT INTO courses (user_id, course_name, course_code, semester, schedule) VALUES (?, ?, ?, ?, ?)",
            (user_id, course_name, course_code, semester, schedule)
        )
        db.commit()
        course_id = cursor.lastrowid
        new_course_data = db.execute("""
            SELECT c.id, c.course_name, c.course_code, c.semester, c.schedule, 0 as student_count
            FROM courses c
            WHERE c.id = ?
            """, (course_id,)).fetchone()
        if not new_course_data:
            print(f"Add Course Error: Failed to retrieve newly added course ID {course_id}")
            raise Exception("Failed to retrieve newly added course.")

        new_course_dict = dict(new_course_data)
        print(f"Course added: {course_id} ({course_code})")
        return jsonify(new_course_dict), 201
    except sqlite3.IntegrityError as e:
        db.rollback()
        if 'courses.course_code' in str(e).lower():
            return jsonify({'error': f'Course with code {course_code} already exists'}), 409
        else:
            print(f"Add Course Integrity Error: {e}")
            return jsonify({'error': 'Could not add course due to a database constraint', 'details': str(e)}), 409
    except Exception as e:
        db.rollback()
        print(f"Add Course Error: {e}")
        return jsonify({'error': 'An error occurred adding course', 'details': str(e)}), 500

@app.route('/api/courses', methods=['GET'])
@login_required
def get_courses():
    user_id = session['user_id']
    db = get_db()
    try:
        cursor = db.execute("""
            SELECT
                c.id, c.course_name, c.course_code, c.semester, c.schedule,
                (SELECT COUNT(*) FROM enrollments e WHERE e.course_id = c.id) AS student_count
            FROM courses c
            WHERE c.user_id = ?                  
            ORDER BY c.course_code COLLATE NOCASE
        """, (user_id,))
        courses = [dict(row) for row in cursor.fetchall()]
        print(f"Fetched {len(courses)} courses for user {user_id}.")
        return jsonify(courses), 200
    except Exception as e:
        print(f"Get Courses Error: {e}")
        return jsonify({'error': 'An error occurred fetching courses', 'details': str(e)}), 500


@app.route('/api/courses/<int:course_id>', methods=['GET'])
@login_required
def get_course(course_id):
    print(f">>> Reached GET /api/courses/{course_id}")
    db = get_db()
    try:
        course_data = db.execute("""
            SELECT
                c.id, c.course_name, c.course_code, c.semester, c.schedule,
                (SELECT COUNT(e.student_id) FROM enrollments e WHERE e.course_id = c.id) as student_count
            FROM courses c
            WHERE c.id = ?
        """, (course_id,)).fetchone()
        if course_data is None:
            return jsonify({'error': 'Course not found'}), 404
        return jsonify(dict(course_data)), 200
    except Exception as e:
        print(f"Get Course (Single) Error: {e}")
        return jsonify({'error': 'An error occurred fetching course details', 'details': str(e)}), 500


@app.route('/api/courses/<int:course_id>', methods=['PUT'])
@login_required
def update_course(course_id):
    print(f">>> Reached PUT /api/courses/{course_id}")
    if not request.is_json: return jsonify({"error": "Request must be JSON"}), 415
    updated_data = request.get_json()
    if not updated_data: return jsonify({"error": "Request body cannot be empty JSON"}), 400

    db = get_db()
    cursor = db.cursor()

    if not db.execute("SELECT 1 FROM courses WHERE id = ?", (course_id,)).fetchone():
        return jsonify({'error': 'Course not found'}), 404

    update_fields = []
    update_values = []
    allowed_fields = ['course_name', 'course_code', 'semester', 'schedule']
    for field in allowed_fields:
        if field in updated_data:
            update_fields.append(f"{field} = ?")
            update_values.append(updated_data[field]) 

    if not update_fields: return jsonify({'message': 'No valid update data provided'}), 400

    update_values.append(course_id) 

    try:
        query = f"UPDATE courses SET {', '.join(update_fields)} WHERE id = ?"
        cursor.execute(query, update_values)
        db.commit()

        if cursor.rowcount == 0:
             print(f"Update Course Warning: Course {course_id} data might not have changed.")

        updated_course_data = db.execute("""
             SELECT
                 c.id, c.course_name, c.course_code, c.semester, c.schedule,
                 (SELECT COUNT(e.student_id) FROM enrollments e WHERE e.course_id = c.id) as student_count
             FROM courses c
             WHERE c.id = ?
         """, (course_id,)).fetchone()
        if not updated_course_data:
             print(f"Update Course Error: Failed to retrieve course data after update for ID {course_id}")
             raise Exception("Failed to retrieve updated course data.")

        print(f"Course updated: {course_id}")
        return jsonify(dict(updated_course_data)), 200
    except sqlite3.IntegrityError as e:
        db.rollback()
        if 'courses.course_code' in str(e).lower() and 'course_code' in updated_data:
             return jsonify({'error': f"Update failed, course code '{updated_data['course_code']}' already exists"}), 409
        else:
            print(f"Update Course Integrity Error: {e}")
            return jsonify({'error': 'Update failed due to a database constraint', 'details': str(e)}), 409
    except Exception as e:
        db.rollback()
        print(f"Update Course Error: {e}")
        return jsonify({'error': 'An error occurred updating course', 'details': str(e)}), 500

@app.route('/api/courses/<int:course_id>', methods=['DELETE'])
@login_required
def delete_course(course_id):
    print(f">>> Reached DELETE /api/courses/{course_id}")
    db = get_db()
    if not db.execute("SELECT 1 FROM courses WHERE id = ?", (course_id,)).fetchone():
        return jsonify({'error': 'Course not found'}), 404
    try:
        cursor = db.cursor()
        cursor.execute("DELETE FROM courses WHERE id = ?", (course_id,))
        db.commit()
        if cursor.rowcount == 0:
             print(f"Delete Course Warning: Course {course_id} found but not deleted.")
             return jsonify({'error': 'Course found but could not be deleted, check related records or database constraints'}), 500
        print(f"Course deleted: {course_id}")
        return jsonify({'message': f'Course with ID {course_id} deleted successfully'}), 200 
    except sqlite3.IntegrityError as e:
         db.rollback()
         print(f"Delete Course Integrity Error: {e}")
         related_tables = []
         if 'enrollments' in str(e).lower(): related_tables.append('enrollments')
         if 'attendance' in str(e).lower(): related_tables.append('attendance records')
         if related_tables:
             error_msg = f"Cannot delete course due to existing related {', '.join(related_tables)}. Please remove them first or ensure database cascading deletes are configured."
         else:
             error_msg = "Cannot delete course, possibly due to existing related records. Check database constraints."
         return jsonify({'error': error_msg, 'details': str(e)}), 409 
    except Exception as e:
        db.rollback()
        print(f"Delete Course Error: {e}")
        return jsonify({'error': 'An error occurred deleting course', 'details': str(e)}), 500

# --- Students API ---
@app.route('/api/students', methods=['POST'])
@login_required
def add_student():
    print(">>> Reached POST /api/students")
    if not request.is_json: return jsonify({"error": "Request must be JSON"}), 415
    new_student = request.get_json()
    if not new_student: return jsonify({"error": "Request body cannot be empty JSON"}), 400

    student_id_val = new_student.get('student_id') 
    full_name = new_student.get('full_name')
    email = new_student.get('email') 
    phone_number = new_student.get('phone_number') 
    
    if not student_id_val or not full_name:
        return jsonify({'error': 'Student ID and Full Name are required'}), 400

    user_id = session['user_id']
    
    db = get_db()
    try:
        cursor = db.execute(
            "INSERT INTO students (user_id, student_id, full_name, email, phone_number) VALUES (?, ?, ?, ?, ?)",
            (user_id, student_id_val.strip().upper(), full_name.strip(), email.strip().lower() if email else None, phone_number.strip() if phone_number else None)
        )
        db.commit()
        student_db_id = cursor.lastrowid 
        created_student = db.execute("SELECT * FROM students WHERE id = ?", (student_db_id,)).fetchone()
        if not created_student:
            print(f"Add Student Error: Failed to retrieve newly added student DB ID {student_db_id}")
            raise Exception("Failed to retrieve newly added student.")

        created_student_dict = dict(created_student)
        created_student_dict['enrolled_course_ids'] = []
        created_student_dict['enrolled_course_codes'] = []
        print(f"Student added: DB ID {student_db_id} (User ID: {student_id_val})")
        return jsonify(created_student_dict), 201
    except sqlite3.IntegrityError as e:
        db.rollback()
        error_msg = str(e).lower()
        if 'students.student_id' in error_msg: 
            return jsonify({'error': f'Student with ID {student_id_val} already exists'}), 409
        if 'students.email' in error_msg and email:
            return jsonify({'error': f'Student with email {email} already exists'}), 409
        print(f"Add Student Integrity Error: {e}")
        return jsonify({'error': 'Student could not be added due to a uniqueness constraint (ID or Email)', 'details': str(e)}), 409
    except Exception as e:
        db.rollback()
        print(f"Add Student Error: {e}")
        return jsonify({'error': 'An error occurred adding student', 'details': str(e)}), 500

@app.route('/api/students', methods=['GET'])
@login_required
def get_students():
    print(">>> Reached GET /api/students")
    user_id = session['user_id']
    db = get_db()
    try:
        students_cursor = db.execute("""
            SELECT s.id, s.student_id, s.full_name, s.email, s.phone_number,
                   GROUP_CONCAT(c.id) AS enrolled_course_ids,
                   GROUP_CONCAT(c.course_code) AS enrolled_course_codes
            FROM students s
            LEFT JOIN enrollments e ON s.id = e.student_id
            LEFT JOIN courses c ON e.course_id = c.id
            WHERE s.user_id = ? 
            GROUP BY s.id, s.student_id, s.full_name, s.email, s.phone_number
            ORDER BY s.full_name COLLATE NOCASE
        """, (user_id,))

        students = []
        for row in students_cursor.fetchall():
            student_dict = dict(row)
            ids_str = student_dict['enrolled_course_ids']
            codes_str = student_dict['enrolled_course_codes']
            student_dict['enrolled_course_ids'] = [int(id_str) for id_str in ids_str.split(',') if id_str] if ids_str else []
            student_dict['enrolled_course_codes'] = [code for code in codes_str.split(',') if code] if codes_str else []
            students.append(student_dict)

        print(f"Fetched {len(students)} students for user {user_id}.")
        return jsonify(students), 200

    except Exception as e:
        print(f"Get Students Error: {e}")
        return jsonify({'error': 'An error occurred fetching students', 'details': str(e)}), 500

# New CSV Import Route
@app.route('/api/students/import', methods=['POST'])
@login_required
def import_students():
    print(">>> Reached POST /api/students/import")
    user_id = session['user_id']
    db = get_db()

    if 'file' not in request.files:
        return jsonify({'error': 'No file part in the request'}), 400
    
    file = request.files['file']

    if file.filename == '':
        return jsonify({'error': 'No file selected for uploading'}), 400

    if not file or not file.filename.lower().endswith('.csv'):
        return jsonify({'error': 'Invalid file type, only CSV allowed'}), 400

    try:
        stream = StringIO(file.stream.read().decode("UTF-8"))
        
        first_line = stream.readline()
        if not first_line:
            return jsonify({'error': 'CSV file is empty or contains only a header with no data.'}), 400
        
        original_headers = [h.strip() for h in first_line.strip().split(',')]
        normalized_headers_map = {h.lower().replace(' ', '').replace('.', ''): h for h in original_headers} # More robust normalization
        
        reg_no_keys = ['registrationnumber', 'regno', 'studentno', 'studentid', 'matricno'] # Added matricno
        name_keys = ['fullname', 'name', 'studentname']

        actual_reg_no_header = None
        actual_name_header = None

        for key in reg_no_keys:
            if key in normalized_headers_map:
                actual_reg_no_header = normalized_headers_map[key]
                break
        
        for key in name_keys:
            if key in normalized_headers_map:
                actual_name_header = normalized_headers_map[key]
                break

        if not actual_reg_no_header or not actual_name_header:
            print(f"Header mapping failed. Original: {original_headers}, Normalized map: {normalized_headers_map}")
            return jsonify({'error': 'CSV must contain headers for "Registration Number" and "Full Name" (or common variations). Could not map headers.'}), 400
        
        stream.seek(0) 
        csv_reader = csv.DictReader(stream) # DictReader will use the first line as headers

        inserted_count = 0
        skipped_count = 0
        errors = []

        for i, row_dict in enumerate(csv_reader):
            reg_no_val = row_dict.get(actual_reg_no_header, '').strip()
            name_val = row_dict.get(actual_name_header, '').strip()

            if not reg_no_val or not name_val:
                skipped_count += 1
                errors.append(f"Row {i+2}: Missing Registration Number or Full Name.") # i+2 because header is row 1, data starts row 2
                continue
            
            reg_no_upper = reg_no_val.upper() 

            try:
                # Note: 'student_id' in DB table is the user-facing registration number.
                cursor = db.execute(
                    "INSERT OR IGNORE INTO students (user_id, student_id, full_name) VALUES (?, ?, ?)",
                    (user_id, reg_no_upper, name_val)
                )
                if cursor.rowcount > 0:
                    inserted_count += 1
                else: 
                    skipped_count += 1
                    errors.append(f"Row {i+2}: Student ID {reg_no_upper} already exists or data unchanged.")
            except sqlite3.Error as e:
                skipped_count += 1
                errors.append(f"Row {i+2} (ID: {reg_no_upper}): Database error - {str(e)}")
        
        db.commit()
        
        message = f"Import complete. Added: {inserted_count}, Skipped/Existing: {skipped_count}."
        if errors:
            print(f"CSV Import for user {user_id} encountered errors: {errors}")
            message += f" Some rows were skipped due to missing data or if they already existed."
        
        print(f"CSV Import for user {user_id}: {message}")
        return jsonify({'message': message, 'inserted': inserted_count, 'skipped': skipped_count, 'errors': errors[:10]}), 200

    except UnicodeDecodeError:
        db.rollback()
        print(f"CSV Import Error for user {user_id}: File is not UTF-8 encoded.")
        return jsonify({'error': 'File must be UTF-8 encoded CSV.'}), 400
    except csv.Error as e:
        db.rollback()
        print(f"CSV Import Error for user {user_id}: CSV formatting error - {e}")
        return jsonify({'error': f'Error parsing CSV file: {e}. Please check format.'}), 400
    except Exception as e:
        db.rollback()
        print(f"CSV Import Error for user {user_id}: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({'error': 'An unexpected error occurred during import.', 'details': str(e)}), 500


@app.route('/api/students/<int:student_db_id>', methods=['GET'])
@login_required
def get_student(student_db_id):
    print(f">>> Reached GET /api/students/{student_db_id}")
    db = get_db()
    try:
        student_cursor = db.execute("""
            SELECT s.id, s.student_id, s.full_name, s.email, s.phone_number,
                   GROUP_CONCAT(c.id) as enrolled_course_ids,
                   GROUP_CONCAT(c.course_code) as enrolled_course_codes
            FROM students s
            LEFT JOIN enrollments e ON s.id = e.student_id
            LEFT JOIN courses c ON e.course_id = c.id
            WHERE s.id = ?
            GROUP BY s.id, s.student_id, s.full_name, s.email, s.phone_number
        """, (student_db_id,))
        student = student_cursor.fetchone()
        if student is None: return jsonify({'error': 'Student not found'}), 404

        student_dict = dict(student)
        ids_str = student_dict['enrolled_course_ids']
        codes_str = student_dict['enrolled_course_codes']
        student_dict['enrolled_course_ids'] = [int(id_str) for id_str in ids_str.split(',') if id_str] if ids_str else []
        student_dict['enrolled_course_codes'] = [code_str for code_str in codes_str.split(',') if code_str] if codes_str else []
        return jsonify(student_dict), 200
    except Exception as e:
        print(f"Get Student (Single) Error: {e}")
        return jsonify({'error': 'An error occurred fetching student details', 'details': str(e)}), 500

@app.route('/api/students/<int:student_db_id>', methods=['PUT'])
@login_required
def update_student(student_db_id):
    print(f">>> Reached PUT /api/students/{student_db_id}")
    if not request.is_json: return jsonify({"error": "Request must be JSON"}), 415
    updated_data = request.get_json()
    if not updated_data: return jsonify({"error": "Request body cannot be empty JSON"}), 400

    db = get_db()

    if not db.execute("SELECT 1 FROM students WHERE id = ?", (student_db_id,)).fetchone():
        return jsonify({'error': 'Student not found'}), 404

    update_fields = []
    update_values = []
    allowed_fields = ['student_id', 'full_name', 'email', 'phone_number']
    for field in allowed_fields:
        if field in updated_data: 
            val = updated_data[field]
            if field == 'student_id' and val: val = val.strip().upper()
            elif field == 'full_name' and val: val = val.strip()
            elif field == 'email' and val: val = val.strip().lower()
            elif field == 'phone_number' and val: val = val.strip()
            update_fields.append(f"{field} = ?")
            update_values.append(val)


    if not update_fields: return jsonify({'message': 'No valid update data provided'}), 400
    update_values.append(student_db_id) 

    try:
        cursor = db.cursor()
        query = f"UPDATE students SET {', '.join(update_fields)} WHERE id = ?"
        cursor.execute(query, update_values)
        db.commit()

        if cursor.rowcount == 0:
            print(f"Update Student Warning: Student DB ID {student_db_id} data might not have changed.")

        updated_student_data = db.execute("""
            SELECT s.id, s.student_id, s.full_name, s.email, s.phone_number,
                   GROUP_CONCAT(c.id) as enrolled_course_ids,
                   GROUP_CONCAT(c.course_code) as enrolled_course_codes
            FROM students s
            LEFT JOIN enrollments e ON s.id = e.student_id
            LEFT JOIN courses c ON e.course_id = c.id
            WHERE s.id = ?
            GROUP BY s.id, s.student_id, s.full_name, s.email, s.phone_number
            """, (student_db_id,)).fetchone()
        if not updated_student_data:
            print(f"Update Student Error: Failed to retrieve student data after update for DB ID {student_db_id}")
            raise Exception("Failed to retrieve updated student data.")

        updated_student_dict = dict(updated_student_data)
        ids_str = updated_student_dict['enrolled_course_ids']
        codes_str = updated_student_dict['enrolled_course_codes']
        updated_student_dict['enrolled_course_ids'] = [int(id_str) for id_str in ids_str.split(',') if id_str] if ids_str else []
        updated_student_dict['enrolled_course_codes'] = [code_str for code_str in codes_str.split(',') if code_str] if codes_str else []
        print(f"Student updated: DB ID {student_db_id}")
        return jsonify(updated_student_dict), 200
    except sqlite3.IntegrityError as e:
        db.rollback()
        error_msg = str(e).lower()
        if 'students.student_id' in error_msg and 'student_id' in updated_data:
             return jsonify({'error': f"Update failed, Student ID '{updated_data['student_id']}' already exists"}), 409
        if 'students.email' in error_msg and updated_data.get('email'):
             return jsonify({'error': f"Update failed, email '{updated_data['email']}' already exists"}), 409
        print(f"Update Student Integrity Error: {e}")
        return jsonify({'error': 'Update failed due to uniqueness constraint (ID or Email)', 'details': str(e)}), 409
    except Exception as e:
        db.rollback()
        print(f"Update Student Error: {e}")
        return jsonify({'error': 'An error occurred updating student', 'details': str(e)}), 500

@app.route('/api/students/<int:student_db_id>', methods=['DELETE'])
@login_required
def delete_student(student_db_id):
    print(f">>> Reached DELETE /api/students/{student_db_id}")
    db = get_db()
    if not db.execute("SELECT 1 FROM students WHERE id = ?", (student_db_id,)).fetchone():
        return jsonify({'error': 'Student not found'}), 404
    try:
        cursor = db.cursor()
        cursor.execute("DELETE FROM students WHERE id = ?", (student_db_id,))
        db.commit()
        if cursor.rowcount == 0:
            print(f"Delete Student Warning: Student DB ID {student_db_id} found but not deleted.")
            return jsonify({'error': 'Student found but could not be deleted, check related records or database constraints'}), 500
        print(f"Student deleted: DB ID {student_db_id}")
        return jsonify({'message': f'Student with DB ID {student_db_id} deleted successfully'}), 200
    except sqlite3.IntegrityError as e:
        db.rollback()
        print(f"Delete Student Integrity Error: {e}")
        related_tables = []
        if 'enrollments' in str(e).lower(): related_tables.append('enrollments')
        if related_tables:
            error_msg = f"Cannot delete student due to existing {', '.join(related_tables)}. Please remove them first or ensure database cascading deletes are configured."
        else:
             error_msg = 'Cannot delete student, possibly due to existing related records (like enrollments). Check constraints.'
        return jsonify({'error': error_msg, 'details': str(e)}), 409
    except Exception as e:
        db.rollback()
        print(f"Delete Student Error: {e}")
        return jsonify({'error': 'An error occurred deleting student', 'details': str(e)}), 500

# --- Enrollments API ---
@app.route('/api/courses/<int:course_id>/students', methods=['GET'])
@login_required
def get_enrolled_students(course_id):
    print(f">>> Reached GET /api/courses/{course_id}/students")
    db = get_db()
    if not db.execute("SELECT 1 FROM courses WHERE id = ?", (course_id,)).fetchone():
        return jsonify({'error': 'Course not found'}), 404
    try:
        students_cursor = db.execute("""
            SELECT s.id, s.student_id, s.full_name, s.email, s.phone_number
            FROM students s
            JOIN enrollments e ON s.id = e.student_id
            WHERE e.course_id = ?
            ORDER BY s.full_name COLLATE NOCASE
        """, (course_id,))
        students = [dict(row) for row in students_cursor.fetchall()]
        print(f"Fetched {len(students)} students enrolled in course {course_id}.")
        return jsonify(students), 200
    except Exception as e:
        print(f"Get Enrolled Students Error: {e}")
        return jsonify({'error': 'An error occurred fetching enrolled students', 'details': str(e)}), 500

@app.route('/api/courses/<int:course_id>/students', methods=['POST'])
@login_required
def mass_enroll_students(course_id):
    print(f">>> Reached POST /api/courses/{course_id}/students (Mass Enroll)")
    if not request.is_json: return jsonify({"error": "Request must be JSON"}), 415
    data = request.get_json()
    if not data: return jsonify({"error": "Request body cannot be empty JSON"}), 400

    student_ids_input = data.get('student_ids') 

    if not isinstance(student_ids_input, list):
        return jsonify({'error': 'student_ids must be provided as a list'}), 400

    db = get_db()
    if not db.execute("SELECT 1 FROM courses WHERE id = ?", (course_id,)).fetchone():
        return jsonify({'error': 'Course not found'}), 404

    added_count = 0
    skipped_count = 0
    errors = []
    non_existent_student_ids = []
    invalid_input_ids = []

    valid_student_ids_to_enroll = set() 
    if not student_ids_input:
        print(f"Mass enrollment for course {course_id}: Received empty student_ids list.")
    else:
        potential_ids = set()
        for sid in student_ids_input:
            try:
                potential_ids.add(int(sid))
            except (ValueError, TypeError):
                invalid_input_ids.append(str(sid))

        if potential_ids:
             placeholders = ','.join('?' * len(potential_ids))
             existing_students_cursor = db.execute(f"SELECT id FROM students WHERE id IN ({placeholders})", list(potential_ids))
             existing_student_db_ids = {row['id'] for row in existing_students_cursor.fetchall()}

             valid_student_ids_to_enroll = potential_ids.intersection(existing_student_db_ids)
             non_existent_student_ids = list(potential_ids - existing_student_db_ids)

    if invalid_input_ids:
        errors.append(f"Invalid non-integer student IDs provided: {', '.join(invalid_input_ids)}")
    if non_existent_student_ids:
        errors.append(f"The following student DB IDs do not exist: {', '.join(map(str, non_existent_student_ids))}")

    if not valid_student_ids_to_enroll:
        total_skipped = len(student_ids_input) 
        result = {
            'message': f'Enrollment process complete. No valid students found to enroll. Added: 0, Skipped/Invalid: {total_skipped}.',
            'added': 0,
            'skipped': total_skipped,
            'errors': errors if errors else []
        }
        status_code = 400 if errors else 200 
        print(f"Mass enrollment for course {course_id}: No valid students to enroll.")
        return jsonify(result), status_code

    try:
        cursor = db.cursor()
        for student_id in valid_student_ids_to_enroll:
            try:
                cursor.execute("INSERT OR IGNORE INTO enrollments (student_id, course_id) VALUES (?, ?)", (student_id, course_id))
                if cursor.rowcount > 0:
                    added_count += 1
            except sqlite3.Error as enroll_err:
                 errors.append(f"DB error enrolling student DB ID {student_id}: {enroll_err}")
                 print(f"Mass Enroll DB Error during insert: {enroll_err} for student {student_id}")
        db.commit()
        total_skipped = len(student_ids_input) - added_count
        result = {
            'message': f'Enrollment process complete. Added: {added_count}, Skipped/Invalid/Existing: {total_skipped}.',
            'added': added_count,
            'skipped': total_skipped
        }
        if errors:
            result['errors'] = errors
            print("Mass Enrollment Errors:", errors)
            status_code = 400 
        else:
            status_code = 200 
        print(f"Mass enrollment for course {course_id} complete. Added: {added_count}, Skipped: {total_skipped}.")
        return jsonify(result), status_code
    except Exception as e:
        db.rollback()
        print(f"Mass Enroll Outer Error: {e}")
        return jsonify({'error': 'An unexpected error occurred during mass enrollment', 'details': str(e)}), 500


# --- Attendance API ---
@app.route('/api/attendance', methods=['POST'])
@login_required
def record_attendance():
    user_id = session['user_id']
    print(">>> Reached POST /api/attendance")
    if not request.is_json:
        return jsonify({"error": "Request must be JSON"}), 415
    data = request.get_json()
    course_id       = data.get('course_id')
    attendance_date = data.get('attendance_date')
    present_ids     = set(map(int, data.get('present_students', [])))
    absent_ids      = set(map(int, data.get('absent_students', [])))

    if not course_id or not attendance_date:
        return jsonify({'error': 'Course ID and attendance date are required'}), 400
    if present_ids & absent_ids:
        return jsonify({'error': 'Some students are both present and absent'}), 400

    db = get_db()
    user_id = session['user_id']

    try:
        course_row = db.execute(
            "SELECT user_id FROM courses WHERE id = ?", (course_id,)
        ).fetchone()
        if not course_row:
            return jsonify({'error': f'Course {course_id} not found'}), 404
        if course_row['user_id'] != user_id:
            return jsonify({'error': 'Unauthorized for this course'}), 403

        all_ids = present_ids | absent_ids
        if all_ids:
            placeholders = ','.join('?' for _ in all_ids)
            params = [course_id, *all_ids]
            rows = db.execute(f"""
                SELECT s.id,
                       CASE WHEN e.course_id IS NOT NULL THEN 1 ELSE 0 END AS enrolled
                  FROM students s
                  LEFT JOIN enrollments e
                    ON s.id = e.student_id AND e.course_id = ?
                 WHERE s.id IN ({placeholders})
                   AND s.user_id = ?  
            """, params + [user_id]).fetchall()

            found = {r['id']: r['enrolled'] for r in rows}
            missing = all_ids - set(found)
            if missing:
                return jsonify({'error': f"Unknown student IDs: {missing}"}), 400
            not_enrolled = [sid for sid, en in found.items() if not en]
            if not_enrolled:
                return jsonify({'error': f"Not enrolled: {not_enrolled}"}), 400

        ps = ','.join(map(str, sorted(present_ids)))
        ab = ','.join(map(str, sorted(absent_ids)))
        existing = db.execute(
            "SELECT id FROM attendance WHERE course_id = ? AND attendance_date = ?",
            (course_id, attendance_date)
        ).fetchone()

        if existing:
            db.execute(
                "UPDATE attendance SET present_students = ?, absent_students = ? WHERE id = ?",
                (ps, ab, existing['id'])
            )
            record_id, status = existing['id'], 200
            msg = "Attendance updated"
        else:
            cur = db.execute(
               "INSERT INTO attendance (user_id, course_id, attendance_date, present_students, absent_students) "
               "VALUES (?, ?, ?, ?, ?)",
               (user_id, course_id, attendance_date, ps, ab)
           )

            record_id, status = cur.lastrowid, 201
            msg = "Attendance created"
        db.commit()
        row = db.execute("""
            SELECT a.id, a.course_id, c.course_code, c.course_name, a.attendance_date,
                   a.present_students, a.absent_students
              FROM attendance a
              JOIN courses c ON a.course_id = c.id
             WHERE a.id = ?
        """, (record_id,)).fetchone()

        rec = dict(row)
        rec['present_students'] = [int(x) for x in rec['present_students'].split(',') if x]
        rec['absent_students']  = [int(x) for x in rec['absent_students'].split(',') if x]
        rec['message']          = msg
        return jsonify(rec), status
    except Exception as e:
        db.rollback()
        print(f"Record Attendance Error: {e}")
        return jsonify({'error': 'Could not record attendance', 'details': str(e)}), 500


@app.route('/api/attendance', methods=['GET'])
@login_required
def get_attendance_records():
    print(">>> Reached GET /api/attendance")
    user_id = session['user_id']
    course_id  = request.args.get('course_id', type=int)
    student_id = request.args.get('student_id', type=int)
    date       = request.args.get('date')      
    limit      = request.args.get('limit', 100, type=int)
    offset     = request.args.get('offset',    0,   type=int)

    db = get_db()
    try:
        sql = """
            SELECT a.id, a.course_id, c.course_code, c.course_name, a.attendance_date,
                   a.present_students, a.absent_students
              FROM attendance a
              JOIN courses c ON a.course_id = c.id
             WHERE c.user_id = ?
        """
        params = [user_id]

        if course_id:
            sql += " AND a.course_id = ?"
            params.append(course_id)
        if student_id:
            pattern = f"%,{student_id},%"
            sql += (" AND (','||a.present_students||',' LIKE ? "
                    " OR ','||a.absent_students||',' LIKE ?)")
            params.extend([pattern, pattern])
        if date:
            sql += " AND a.attendance_date = ?"
            params.append(date)

        sql += " ORDER BY a.attendance_date DESC LIMIT ? OFFSET ?"
        params.extend([limit, offset])

        rows = db.execute(sql, tuple(params)).fetchall()
        out = []
        for r in rows:
            d = dict(r)
            d['present_students'] = [int(x) for x in d['present_students'].split(',') if x]
            d['absent_students']  = [int(x) for x in d['absent_students'].split(',') if x]
            out.append(d)

        print(f"Fetched {len(out)} records for user {user_id}")
        return jsonify(out), 200

    except Exception as e:
        print(f"Get Attendance Error: {e}")
        return jsonify({'error': 'Could not fetch attendance', 'details': str(e)}), 500

@app.route('/api/attendance/<int:attendance_id>', methods=['GET'])
@login_required
def get_attendance_record(attendance_id):
    print(f">>> Reached GET /api/attendance/{attendance_id}")
    db = get_db()
    try:
        attendance_cursor = db.execute("""
            SELECT a.id, a.course_id, c.course_code, c.course_name, a.attendance_date,
                   a.present_students, a.absent_students
            FROM attendance a JOIN courses c ON a.course_id = c.id WHERE a.id = ?
            """, (attendance_id,))
        record = attendance_cursor.fetchone()
        if record is None: return jsonify({'error': 'Attendance record not found'}), 404

        record_dict = dict(record)
        record_dict['present_students'] = [int(id_str) for id_str in record_dict['present_students'].split(',') if id_str]
        record_dict['absent_students'] = [int(id_str) for id_str in record_dict['absent_students'].split(',') if id_str]
        return jsonify(record_dict), 200
    except Exception as e:
        print(f"Get Attendance Record (Single) Error: {e}")
        return jsonify({'error': 'An error occurred fetching attendance record', 'details': str(e)}), 500

@app.route('/api/attendance/<int:attendance_id>', methods=['DELETE'])
@login_required
def delete_attendance_record(attendance_id):
    print(f">>> Reached DELETE /api/attendance/{attendance_id}")
    db = get_db()
    if not db.execute("SELECT 1 FROM attendance WHERE id = ?", (attendance_id,)).fetchone():
        return jsonify({'error': 'Attendance record not found'}), 404
    try:
        cursor = db.cursor()
        cursor.execute("DELETE FROM attendance WHERE id = ?", (attendance_id,))
        db.commit()
        if cursor.rowcount == 0:
             print(f"Delete Attendance Warning: Record {attendance_id} found but not deleted.")
             return jsonify({'error': 'Attendance record found but could not be deleted'}), 500
        print(f"Attendance record deleted: {attendance_id}")
        return jsonify({'message': f'Attendance record with ID {attendance_id} deleted successfully'}), 200
    except Exception as e:
        db.rollback()
        print(f"Delete Attendance Record Error: {e}")
        return jsonify({'error': 'An error occurred deleting attendance record', 'details': str(e)}), 500

@app.route('/api/reports/semester', methods=['GET'])
@login_required
def get_semester_report():
    print(">>> Reached GET /api/reports/semester")
    db = get_db()
    args = request.args
    course_id_filter = args.get('course_id', type=int) 
    semester_filter = args.get('semester')

    if not course_id_filter and not semester_filter:
        return jsonify({'error': 'Either course_id or semester must be provided as a filter'}), 400

    query_conditions = []
    params = []

    course_filter_sql = "SELECT id FROM courses "
    course_filter_params = []
    course_conditions = ["user_id = ?"] 
    course_filter_params.append(session['user_id'])

    if course_id_filter:
         course_conditions.append("id = ?")
         course_filter_params.append(course_id_filter)
    if semester_filter:
        course_conditions.append("semester = ?")
        course_filter_params.append(semester_filter)

    if len(course_conditions) > 1 : 
        course_filter_sql += "WHERE " + " AND ".join(course_conditions)
    else: 
         return jsonify({'error': 'Report filter (course or semester) is missing or invalid for this user'}), 400

    try:
         relevant_courses_cursor = db.execute(course_filter_sql, course_filter_params)
         relevant_course_ids = [row['id'] for row in relevant_courses_cursor.fetchall()]

         if not relevant_course_ids:
             return jsonify({'message': 'No courses found matching the filter criteria for this user', 'report_data': []}), 200 

         placeholders_courses = ','.join('?' * len(relevant_course_ids))
         enrolled_students_cursor = db.execute(f"""
             SELECT DISTINCT s.id, s.student_id as user_facing_id, s.full_name
             FROM students s
             JOIN enrollments e ON s.id = e.student_id
             WHERE e.course_id IN ({placeholders_courses}) AND s.user_id = ?
         """, relevant_course_ids + [session['user_id']])
         enrolled_students = {row['id']: dict(row) for row in enrolled_students_cursor.fetchall()}

         if not enrolled_students:
             return jsonify({'message': 'No students found enrolled in the selected course(s) for this user', 'report_data': []}), 200 

         attendance_records_cursor = db.execute(f"""
             SELECT course_id, attendance_date, present_students, absent_students
             FROM attendance
             WHERE course_id IN ({placeholders_courses}) AND user_id = ?
             ORDER BY attendance_date
         """, relevant_course_ids + [session['user_id']])

         student_stats = {
             student_id: {
                 'present_count': 0,
                 'absent_count': 0,
                 'total_sessions': 0, 
                 'details': enrolled_students[student_id] 
             } for student_id in enrolled_students
         }

         processed_dates_per_course = {} 

         for record in attendance_records_cursor.fetchall():
            record_course_id = record['course_id']
            record_date = record['attendance_date']

            if record_course_id not in processed_dates_per_course:
                processed_dates_per_course[record_course_id] = set()
            if record_date in processed_dates_per_course[record_course_id]:
                continue 
            processed_dates_per_course[record_course_id].add(record_date)

            present_ids = set(int(id_str) for id_str in record['present_students'].split(',') if id_str)
            absent_ids = set(int(id_str) for id_str in record['absent_students'].split(',') if id_str)
            session_student_ids = present_ids.union(absent_ids) 

            enrolled_in_this_course_cursor = db.execute("""
                SELECT student_id FROM enrollments WHERE course_id = ?
            """, (record_course_id,))
            enrolled_in_this_course_ids = {row['student_id'] for row in enrolled_in_this_course_cursor.fetchall()}
            relevant_students_for_session = session_student_ids.intersection(enrolled_in_this_course_ids)

            for student_id in relevant_students_for_session:
                 if student_id in student_stats: 
                     student_stats[student_id]['total_sessions'] += 1
                     if student_id in present_ids:
                         student_stats[student_id]['present_count'] += 1
                     elif student_id in absent_ids:
                         student_stats[student_id]['absent_count'] += 1

         report_data = []
         for student_id, stats in student_stats.items():
             total_sessions = stats['total_sessions']
             percentage = 'N/A' 
             if total_sessions > 0:
                 percentage = round((stats['present_count'] / total_sessions) * 100, 1)
             report_data.append({
                 'student_db_id': student_id,
                 'student_id': stats['details']['user_facing_id'], 
                 'full_name': stats['details']['full_name'],
                 'present_count': stats['present_count'],
                 'absent_count': stats['absent_count'],
                 'total_sessions': total_sessions,
                 'attendance_percentage': percentage
             })
         report_data.sort(key=lambda x: x['full_name'].lower())
         print(f"Generated semester/course report. Filters: course_id={course_id_filter}, semester={semester_filter}. Found {len(report_data)} student records.")
         return jsonify({'report_data': report_data}), 200
    except ValueError:
        return jsonify({'error': 'Invalid integer format for course_id filter'}), 400
    except sqlite3.Error as db_err:
        print(f"Get Semester Report DB Error: {db_err}")
        return jsonify({'error': 'Database error generating report', 'details': str(db_err)}), 500
    except Exception as e:
        print(f"Get Semester Report Unexpected Error: {e}")
        return jsonify({'error': 'An unexpected error occurred generating the report', 'details': str(e)}), 500

# --- Initialization and Run ---
if __name__ == '__main__':
    print("Application starting...")
    if not os.path.exists(DATABASE):
        init_db()
    port = int(os.environ.get("PORT", 7860))
    is_debug = os.environ.get("FLASK_DEBUG", "False").lower() == "true"
    print(f"Flask Debug Mode: {is_debug}")
    print(f"Attempting to start Flask server on host 0.0.0.0 port {port}")
    # Let Flask manage reloader based on debug state for simplicity
    app.run(debug=is_debug, host='0.0.0.0', port=port)