import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api from "../services/api";

const fields = [
  { name: "first_name", label: "First name", type: "text" },
  { name: "last_name", label: "Last name", type: "text" },
  { name: "email", label: "Email", type: "email" },
  { name: "position", label: "Position", type: "text" },
  { name: "department", label: "Department", type: "text" },
  { name: "salary", label: "Salary", type: "number" },
  { name: "date_of_joining", label: "Date of joining", type: "date" },
];

function EditEmployee() {
  const { eid } = useParams();
  const navigate = useNavigate();
  const previewUrl = useRef("");

  const [values, setValues] = useState(null);
  const [existingPicture, setExistingPicture] = useState("");
  const [picture, setPicture] = useState(null);
  const [preview, setPreview] = useState("");
  const [error, setError] = useState("");
  const [pictureError, setPictureError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    const loadEmployee = async () => {
      try {
        const { data } = await api.get(`/api/v1/emp/employees/${eid}`, {
          signal: controller.signal,
        });

        const employee = data.employee;

        // populate the form using the employee returned by the backend
        setValues({
          first_name: employee.first_name || "",
          last_name: employee.last_name || "",
          email: employee.email || "",
          position: employee.position || "",
          department: employee.department || "",
          salary: String(employee.salary ?? ""),
          date_of_joining: employee.date_of_joining?.slice(0, 10) || "",
        });

        setExistingPicture(
          employee.profile_picture
            ? new URL(employee.profile_picture, import.meta.env.VITE_API_URL)
                .href
            : "",
        );
      } catch (error) {
        if (controller.signal.aborted) return;

        setError(
          error.response?.data?.message ||
            "Unable to load the employee. Please try again.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    };

    loadEmployee();

    return () => controller.abort();
  }, [eid]);

  // release the selected picture preview when the page closes
  useEffect(() => {
    return () => {
      if (previewUrl.current) {
        URL.revokeObjectURL(previewUrl.current);
      }
    };
  }, []);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setValues((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handlePictureChange = (event) => {
    const file = event.target.files?.[0];

    if (previewUrl.current) {
      URL.revokeObjectURL(previewUrl.current);
      previewUrl.current = "";
    }

    setPicture(null);
    setPreview("");
    setPictureError("");

    if (!file) return;

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(file.type)) {
      setPictureError("Choose a JPEG, PNG, or WebP image.");
      event.target.value = "";
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setPictureError("Profile picture cannot exceed 2 MB.");
      event.target.value = "";
      return;
    }

    const url = URL.createObjectURL(file);
    previewUrl.current = url;

    setPicture(file);
    setPreview(url);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (isSubmitting || pictureError || !values) return;

    setError("");

    const trimmedValues = Object.fromEntries(
      Object.entries(values).map(([key, value]) => [key, value.trim()]),
    );

    if (Object.values(trimmedValues).some((value) => !value)) {
      setError("Please complete all required fields.");
      return;
    }

    setIsSubmitting(true);

    try {
      const formData = new FormData();

      Object.entries(trimmedValues).forEach(([key, value]) => {
        formData.append(key, value);
      });

      // omit the picture field to preserve the existing image
      if (picture) {
        formData.append("profile_picture", picture);
      }

      await api.put(`/api/v1/emp/employees/${eid}`, formData);

      navigate("/employees", {
        replace: true,
        state: { message: "Employee updated successfully." },
      });
    } catch (error) {
      const response = error.response?.data;

      const validationMessages = response?.errors
        ?.map((item) => item.msg)
        .filter(Boolean)
        .join(" ");

      setError(
        validationMessages ||
          response?.message ||
          "Unable to update the employee. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const displayedPicture = preview || existingPicture;

  return (
    <section className="employee-form-page">
      <h2>Edit Employee</h2>

      {isLoading && <p role="status">Loading employee...</p>}

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      {!isLoading && !values && (
        <div className="form-actions">
          <Link className="secondary-button" to="/employees">
            Back to Employees
          </Link>
        </div>
      )}

      {!isLoading && values && (
        <form className="employee-form" onSubmit={handleSubmit}>
          <div className="form-grid">
            {fields.map((field) => (
              <div className="form-field" key={field.name}>
                <label htmlFor={field.name}>{field.label}</label>

                <input
                  id={field.name}
                  name={field.name}
                  type={field.type}
                  value={values[field.name]}
                  onChange={handleChange}
                  min={field.type === "number" ? "0" : undefined}
                  step={field.type === "number" ? "0.01" : undefined}
                  required
                />
              </div>
            ))}

            <div className="form-field">
              <label htmlFor="profile_picture">
                Replace profile picture (optional)
              </label>

              <input
                id="profile_picture"
                name="profile_picture"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handlePictureChange}
                aria-describedby={
                  pictureError ? "picture-help picture-error" : "picture-help"
                }
                aria-invalid={Boolean(pictureError)}
              />

              <small id="picture-help">
                JPEG, PNG, or WebP. Maximum 2 MB. Leave empty to keep the
                current picture.
              </small>

              {pictureError && (
                <p id="picture-error" className="form-error" role="alert">
                  {pictureError}
                </p>
              )}
            </div>
          </div>

          {displayedPicture && (
            <div className="picture-preview">
              <img
                src={displayedPicture}
                alt={
                  preview
                    ? "New profile picture preview"
                    : "Current employee profile picture"
                }
              />
            </div>
          )}

          <div className="form-actions">
            <Link className="secondary-button" to="/employees">
              Cancel
            </Link>

            <button
              className="primary-button"
              type="submit"
              disabled={isSubmitting || Boolean(pictureError)}
            >
              {isSubmitting ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}

export default EditEmployee;
