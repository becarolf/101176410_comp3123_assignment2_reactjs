import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import api from "../services/api";

const formatSalary = (salary) =>
  new Intl.NumberFormat("en-CA", {
    style: "currency",
    currency: "CAD",
  }).format(salary);

const formatDate = (value) => {
  if (!value) return "Not provided";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Not provided";

  return date.toLocaleDateString("en-CA", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
};

const pictureUrl = (path) => new URL(path, import.meta.env.VITE_API_URL).href;

function Employees() {
  const navigate = useNavigate();
  const location = useLocation();
  const detailsDialog = useRef(null);

  const [employees, setEmployees] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(location.state?.message || "");

  const [department, setDepartment] = useState("");
  const [position, setPosition] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearch, setHasSearch] = useState(false);

  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [isLoadingDetails, setIsLoadingDetails] = useState(false);
  const [detailsError, setDetailsError] = useState("");
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    const controller = new AbortController();

    const loadEmployees = async () => {
      try {
        const { data } = await api.get("/api/v1/emp/employees", {
          signal: controller.signal,
        });

        setEmployees(data.employees);
      } catch (error) {
        if (controller.signal.aborted) return;

        setError(
          error.response?.data?.message ||
            "Unable to load employees. Please try again.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    };

    loadEmployees();

    return () => controller.abort();
  }, []);

  const searchEmployees = async (clear = false) => {
    if (isLoading || isSearching || deletingId) return;

    const params = {};

    if (!clear) {
      if (department.trim()) {
        params.department = department.trim();
      }

      if (position.trim()) {
        params.position = position.trim();
      }
    }

    const searching = Object.keys(params).length > 0;

    setError("");
    setSuccess("");
    setIsSearching(true);

    try {
      // retrieve filtered results from the backend
      const { data } = await api.get(
        searching ? "/api/v1/emp/employees/search" : "/api/v1/emp/employees",
        { params },
      );

      setEmployees(data.employees);
      setHasSearch(searching);

      if (clear) {
        setDepartment("");
        setPosition("");
      }
    } catch (error) {
      setError(
        error.response?.data?.message ||
          "Unable to search employees. Please try again.",
      );
    } finally {
      setIsSearching(false);
    }
  };

  const handleSearch = (event) => {
    event.preventDefault();
    searchEmployees();
  };

  const handleViewDetails = async (employeeId) => {
    setSelectedEmployee(null);
    setDetailsError("");
    setIsLoadingDetails(true);
    detailsDialog.current.showModal();

    try {
      const { data } = await api.get(`/api/v1/emp/employees/${employeeId}`);

      setSelectedEmployee(data.employee);
    } catch (error) {
      setDetailsError(
        error.response?.data?.message ||
          "Unable to load employee details. Please try again.",
      );
    } finally {
      setIsLoadingDetails(false);
    }
  };

  const handleDelete = async (employee) => {
    if (deletingId || isSearching) return;

    const confirmed = window.confirm(
      `Delete ${employee.first_name} ${employee.last_name}? This cannot be undone.`,
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");
    setDeletingId(employee._id);

    try {
      // the delete endpoint receives the employee ID as a query parameter
      await api.delete("/api/v1/emp/employees", {
        params: { eid: employee._id },
      });

      setEmployees((previous) =>
        previous.filter((item) => item._id !== employee._id),
      );

      setSuccess("Employee deleted successfully.");
    } catch (error) {
      setError(
        error.response?.data?.message ||
          "Unable to delete the employee. Please try again.",
      );
    } finally {
      setDeletingId(null);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/login", { replace: true });
  };

  return (
    <section className="employees-page">
      <div className="employees-header">
        <h2>Employees</h2>

        <Link className="primary-button" to="/employees/add">
          Add Employee
        </Link>
      </div>

      <form className="employee-search" onSubmit={handleSearch}>
        <div className="form-field">
          <label htmlFor="search-department">Department</label>
          <input
            id="search-department"
            name="department"
            type="text"
            value={department}
            onChange={(event) => setDepartment(event.target.value)}
            maxLength={100}
            placeholder="e.g. Engineering"
          />
        </div>

        <div className="form-field">
          <label htmlFor="search-position">Position</label>
          <input
            id="search-position"
            name="position"
            type="text"
            value={position}
            onChange={(event) => setPosition(event.target.value)}
            maxLength={100}
            placeholder="e.g. Developer"
          />
        </div>

        <div className="search-buttons">
          <button
            className="primary-button"
            type="submit"
            disabled={isLoading || isSearching || Boolean(deletingId)}
          >
            {isSearching ? "Searching..." : "Search"}
          </button>

          <button
            className="secondary-button"
            type="button"
            onClick={() => searchEmployees(true)}
            disabled={isLoading || isSearching || Boolean(deletingId)}
          >
            Clear
          </button>
        </div>
      </form>

      {success && (
        <p className="form-success" role="status">
          {success}
        </p>
      )}

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      {isLoading && <p role="status">Loading employees...</p>}

      {isSearching && <p role="status">Searching employees...</p>}

      {!isLoading && !isSearching && !error && employees.length === 0 && (
        <p>
          {hasSearch ? "No employees match your search." : "No employees yet."}
        </p>
      )}

      {!isLoading && !isSearching && employees.length > 0 && (
        <div className="table-container">
          <table className="employees-table">
            <caption className="visually-hidden">
              {hasSearch ? "Employee search results" : "Your employees"}
            </caption>

            <thead>
              <tr>
                <th scope="col">Picture</th>
                <th scope="col">Name</th>
                <th scope="col">Position</th>
                <th scope="col">Department</th>
                <th scope="col">Email</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>

            <tbody>
              {employees.map((employee) => (
                <tr key={employee._id}>
                  <td>
                    {employee.profile_picture ? (
                      <img
                        className="employee-picture"
                        src={pictureUrl(employee.profile_picture)}
                        alt={`${employee.first_name} ${employee.last_name}`}
                      />
                    ) : (
                      <span
                        className="employee-placeholder"
                        role="img"
                        aria-label="No profile picture"
                      >
                        {employee.first_name?.charAt(0)}
                        {employee.last_name?.charAt(0)}
                      </span>
                    )}
                  </td>

                  <td>
                    {employee.first_name} {employee.last_name}
                  </td>
                  <td>{employee.position}</td>
                  <td>{employee.department}</td>
                  <td>{employee.email}</td>

                  <td>
                    <div className="table-actions">
                      <button
                        className="action-button"
                        type="button"
                        onClick={() => handleViewDetails(employee._id)}
                        aria-label={`View details for ${employee.first_name} ${employee.last_name}`}
                      >
                        Details
                      </button>

                      <Link
                        className="action-button"
                        to={`/employees/${employee._id}/edit`}
                        aria-label={`Edit ${employee.first_name} ${employee.last_name}`}
                      >
                        Edit
                      </Link>

                      <button
                        className="action-button delete-button"
                        type="button"
                        disabled={Boolean(deletingId)}
                        onClick={() => handleDelete(employee)}
                        aria-label={`Delete ${employee.first_name} ${employee.last_name}`}
                      >
                        {deletingId === employee._id ? "Deleting..." : "Delete"}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="employees-footer">
        <button className="logout-button" type="button" onClick={handleLogout}>
          Logout
        </button>
      </div>

      <dialog
        ref={detailsDialog}
        className="employee-dialog"
        aria-labelledby="employee-details-title"
      >
        <h2 id="employee-details-title">Employee Details</h2>

        {isLoadingDetails && <p role="status">Loading employee details...</p>}

        {detailsError && (
          <p className="form-error" role="alert">
            {detailsError}
          </p>
        )}

        {!isLoadingDetails && selectedEmployee && (
          <>
            <div className="details-picture">
              {selectedEmployee.profile_picture ? (
                <img
                  src={pictureUrl(selectedEmployee.profile_picture)}
                  alt={`${selectedEmployee.first_name} ${selectedEmployee.last_name}`}
                />
              ) : (
                <span
                  className="employee-placeholder"
                  role="img"
                  aria-label="No profile picture"
                >
                  {selectedEmployee.first_name?.charAt(0)}
                  {selectedEmployee.last_name?.charAt(0)}
                </span>
              )}
            </div>

            <dl className="employee-details">
              <dt>Name</dt>
              <dd>
                {selectedEmployee.first_name} {selectedEmployee.last_name}
              </dd>

              <dt>Email</dt>
              <dd>{selectedEmployee.email}</dd>

              <dt>Position</dt>
              <dd>{selectedEmployee.position}</dd>

              <dt>Department</dt>
              <dd>{selectedEmployee.department}</dd>

              <dt>Salary</dt>
              <dd>{formatSalary(selectedEmployee.salary)}</dd>

              <dt>Date of joining</dt>
              <dd>{formatDate(selectedEmployee.date_of_joining)}</dd>
            </dl>
          </>
        )}

        <div className="form-actions">
          <button
            className="secondary-button"
            type="button"
            onClick={() => detailsDialog.current.close()}
          >
            Close
          </button>
        </div>
      </dialog>
    </section>
  );
}

export default Employees;
