import { useEffect, useState } from "react";

export default function EmployeeManagement({ apiUrl, getAuthHeaders }) {
  const [employees, setEmployees] = useState([]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");

  async function request(path = "", method = "GET", body) {
    const response = await fetch(
      `${apiUrl}/api/employees${path}`,
      {
        method,
        headers: {
          ...getAuthHeaders(),
          "Content-Type": "application/json"
        },
        ...(body ? { body: JSON.stringify(body) } : {})
      }
    );

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.message || "Request failed");
    }

    return result;
  }

  async function loadEmployees() {
    try {
      const result = await request();
      setEmployees(result.data);
    } catch (error) {
      setMessage(error.message);
    }
  }

  useEffect(() => {
    loadEmployees();
  }, []);

  async function addEmployee(event) {
    event.preventDefault();

    try {
      await request("", "POST", { name, email, password });
      setName("");
      setEmail("");
      setPassword("");
      setMessage("Employee added successfully.");
      loadEmployees();
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function editEmployee(employee) {
    const newEmail = prompt("Enter new email:", employee.email);

    if (!newEmail) return;

    try {
      await request(`/${employee.id}`, "PUT", {
        email: newEmail
      });

      setMessage("Employee updated successfully.");
      loadEmployees();
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function deleteEmployee(id) {
    if (!confirm("Delete this employee account?")) return;

    try {
      await request(`/${id}`, "DELETE");
      setMessage("Employee deleted successfully.");
      loadEmployees();
    } catch (error) {
      setMessage(error.message);
    }
  }

  const buttonStyle = {
    padding: "10px 16px",
    background: "#2563eb",
    color: "white",
    border: "none",
    borderRadius: "6px",
    cursor: "pointer"
  };

  const inputStyle = {
    padding: "12px",
    border: "1px solid #cbd5e1",
    borderRadius: "6px"
  };

  return (
    <section className="table-section">
      <h2>Add Employee</h2>

      <form
        onSubmit={addEmployee}
        style={{
          display: "flex",
          gap: "12px",
          flexWrap: "wrap",
          margin: "20px 0"
        }}
      >
        <input
          style={inputStyle}
          placeholder="Employee name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />

        <input
          style={inputStyle}
          type="email"
          placeholder="Email address"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <input
          style={inputStyle}
          type="password"
          placeholder="Password"
          minLength={8}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />

        <button style={buttonStyle} type="submit">
          + Add Employee
        </button>
      </form>

      {message && <p>{message}</p>}

      <h2 style={{ margin: "25px 0" }}>
        Employee Accounts
      </h2>

      <table>
        <thead>
          <tr>
            <th>ID</th>
            <th>Name</th>
            <th>Email</th>
            <th>Role</th>
            <th>Actions</th>
          </tr>
        </thead>

        <tbody>
          {employees.map((employee) => (
            <tr key={employee.id}>
              <td>{employee.id}</td>
              <td>{employee.name}</td>
              <td>{employee.email}</td>
              <td>{employee.role}</td>

              <td>
                {employee.role === "Employee" ? (
                  <>
                    <button
                      style={buttonStyle}
                      onClick={() => editEmployee(employee)}
                    >
                      Edit
                    </button>

                    <button
                      style={{
                        ...buttonStyle,
                        background: "#dc2626",
                        marginLeft: "8px"
                      }}
                      onClick={() => deleteEmployee(employee.id)}
                    >
                      Delete
                    </button>
                  </>
                ) : (
                  "Protected"
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}