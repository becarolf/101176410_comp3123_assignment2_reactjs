import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../services/api";

const initialValues = {
  first_name: "",
  last_name: "",
  email: "",
  position: "",
  department: "",
  salary: "",
  date_of_joining: "",
};

function AddEmployee() {
  const navigate = useNavigate();

  const [values, setValues] = useState(initialValues);
  const [picture, setPicture] = useState(null);
  const [preview, setPreview] = useState("");
  const [error, setError] = useState("");
  const [pictureError, setPictureError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const previewUrl = useRef("");

  // release the preview URL when the page closes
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

    // release the previous preview before selecting another picture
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

    if (isSubmitting || pictureError) return;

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

      if (picture) {
        formData.append("profile_picture", picture);
      }

      // the browser sets the multipart Content-Type and boundary
      await api.post("/api/v1/emp/employees", formData);

      navigate("/employees", {
        replace: true,
        state: { message: "Employee created successfully." },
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
          "Unable to save the employee. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="employee-form-page">
      <h2>Add Employee</h2>

      <form className="employee-form" onSubmit={handleSubmit}>
        <div className="form-grid">
          <div className="form-field">
            <label htmlFor="first_name">First name</label>
            <input
              id="first_name"
              name="first_name"
              value={values.first_name}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="last_name">Last name</label>
            <input
              id="last_name"
              name="last_name"
              value={values.last_name}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              name="email"
              type="email"
              value={values.email}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="position">Position</label>
            <input
              id="position"
              name="position"
              value={values.position}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="department">Department</label>
            <input
              id="department"
              name="department"
              value={values.department}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="salary">Salary</label>
            <input
              id="salary"
              name="salary"
              type="number"
              min="0"
              step="0.01"
              value={values.salary}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="date_of_joining">Date of joining</label>
            <input
              id="date_of_joining"
              name="date_of_joining"
              type="date"
              value={values.date_of_joining}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="profile_picture">Profile picture (optional)</label>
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

            <small id="picture-help">JPEG, PNG, or WebP. Maximum 2 MB.</small>

            {pictureError && (
              <p id="picture-error" className="form-error" role="alert">
                {pictureError}
              </p>
            )}
          </div>
        </div>

        {preview && (
          <div className="picture-preview">
            <img src={preview} alt="Selected profile picture preview" />
          </div>
        )}

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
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
            {isSubmitting ? "Saving..." : "Save Employee"}
          </button>
        </div>
      </form>
    </section>
  );
}

export default AddEmployee;
