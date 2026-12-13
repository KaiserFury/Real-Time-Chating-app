import { useContext, useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import apiClient from "../api/apiClient.js";
import { AuthContext } from "../context/AuthContext.js";

export function RegisterForm() {
  const navigate = useNavigate();
  const { setUser } = useContext(AuthContext);
  const [formData, setFormData] = useState({
    name: "",
    username: "",
    password: "",
    confirmPassword: "",
    profilePicture: "",
  });
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fileName, setFileName] = useState("");
  const [previewUrl, setPreviewUrl] = useState("");

  const handleChange = (event) => {
    const { name, value, files } = event.target;

    if (files && files.length > 0) {
      const selectedFile = files[0];
      setFormData((previous) => ({ ...previous, [name]: selectedFile }));
      setFileName(selectedFile.name);
      setPreviewUrl(URL.createObjectURL(selectedFile)); // for image preview
    } else {
      setFormData((previous) => ({ ...previous, [name]: value }));
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    setIsSubmitting(true);

    try {
      const form = new FormData();
      form.append("name", formData.name);
      form.append("username", formData.username);
      form.append("password", formData.password);
      if (formData.profilePicture) {
        form.append("profilePicture", formData.profilePicture);
      }

      const response = await apiClient("/api/auth/register", {
        method: "POST",
        body: form,
      });

      setUser(response.user);
    } catch (err) {
      setError(err.message || "Unable to create account");
    } finally {
      setIsSubmitting(false);
    }

  };
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);
  return (
    <main className="auth-layout">
      <section className="auth-sheet">
        <h1 tabIndex={-1}>Create your account</h1>
        <form
          onSubmit={handleSubmit}
          encType="multipart/form-data"
        >
          {/* Profile Photo Upload Dropzone */}
          <div>
            <label>
              Profile Photo <span className="font-normal">(optional)</span>
            </label>
            <label
              htmlFor="dropzone-file"
            >
              {previewUrl ? (
                <div className="flex items-center gap-3 p-3">
                  <img
                    src={previewUrl}
                    alt="Selected profile preview"
                    className="h-12 w-12 rounded-full object-cover"
                  />
                  <div className="text-left overflow-hidden">
                    <p className="text-xs font-semibold truncate max-w-[170px]">
                      {fileName}
                    </p>
                    <span className="text-[11px] font-medium">
                      Click to change photo
                    </span>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-2 text-center">
                  <svg
                    className="w-7 h-7 mb-1.5 transition-colors"
                    aria-hidden="true"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="1.8"
                      d="M15 17h3a3 3 0 0 0 0-6h-.025a5.56 5.56 0 0 0 .025-.5A5.5 5.5 0 0 0 7.207 9.021C7.137 9.017 7.071 9 7 9a4 4 0 1 0 0 8h2.167M12 19v-9m0 0-2 2m2-2 2 2"
                    />
                  </svg>
                  <p className="text-xs font-medium">
                    <span className="font-semibold">Click to upload</span> or drag photo
                  </p>
                  <p className="text-[11px] mt-0.5">PNG, JPG, or WebP up to 5 MB</p>
                </div>
              )}
              <input
                id="dropzone-file"
                type="file"
                className="sr-only"
                name="profilePicture"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleChange}
              />
            </label>
          </div>

          <div>
            <label
              htmlFor="name"
            >
              Your Name
            </label>
            <input
              name="name"
              id="name"
              value={formData.name}
              onChange={handleChange}
              placeholder="Rahul Kumar"
              required
            />
          </div>

          <div>
            <label
              htmlFor="username"
            >
              Username
            </label>
            <input
              name="username"
              id="username"
              value={formData.username}
              onChange={handleChange}
              placeholder="rahul_kumar"
              required
            />
          </div>

          <div>
            <label
              htmlFor="password"
            >
              Password
            </label>
            <input
              type="password"
              name="password"
              id="password"
              value={formData.password}
              onChange={handleChange}
              placeholder="••••••••"
              required
            />
          </div>

          <div>
            <label
              htmlFor="confirmPassword"
            >
              Confirm password
            </label>
            <input
              type="password"
              name="confirmPassword"
              id="confirmPassword"
              value={formData.confirmPassword}
              onChange={handleChange}
              placeholder="••••••••"
              required
            />
          </div>

          {error && (
            <div role="alert">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
          >
            {isSubmitting ? "Creating account..." : "Create an account"}
          </button>
        </form>
      </section>
      <aside className="auth-note">
        <p>Have an account?{" "}
          <button
            type="button"
            onClick={() => navigate("/login")}
          >
            Login
          </button>
        </p>
        <p>Your conversations stay private between you and each friend.</p>
      </aside>
    </main>
  );
}
