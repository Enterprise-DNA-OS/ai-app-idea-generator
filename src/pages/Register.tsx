import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Auth as AuthForm } from "@/components/auth/Auth";
import { useUser } from "@/contexts/UserContext";

const Register = () => {
  const navigate = useNavigate();
  const { user, loading } = useUser();

  useEffect(() => {
    if (!loading && user) {
      navigate("/projects", { replace: true });
    }
  }, [user, loading, navigate]);

  return (
    <div className="container flex items-center justify-center py-12 lg:pt-32">
      <div className="w-full max-w-md">
        <AuthForm onSuccess={() => navigate("/projects")} titleSignUp="Create your account" />
      </div>
    </div>
  );
};

export default Register;
