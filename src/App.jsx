import React, { useEffect } from "react";
import { useAuth } from "./store/authStore";
import { connectSocket, disconnectSocket } from "./socket";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Home from "./pages/Home";
import GlobalCallListener from "./components/Globalcalllistener ";

export default function App() {
  const { user, token, initFromStorage } = useAuth();

  useEffect(() => {
    // ✅ Initialize user & token from localStorage
    initFromStorage();
  }, [initFromStorage]);

  useEffect(() => {
    // ✅ Connect socket only when user and token exist
    if (user && token) {
      console.log("🔌 Connecting socket for:", user.displayName);
      connectSocket(token);
    }

    // ✅ Disconnect socket when tab is closed or user logs out
    const handleBeforeUnload = () => disconnectSocket();
    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
      disconnectSocket();
    };
  }, [user, token]);

  // Super-minimal routing via URL path
  const path = window.location.pathname;

  if (!user) {
    if (path === "/register") return <Register />;
    return <Login />;
  }

  return (
    <>
      {/* GlobalCallListener listens for incoming calls */}
      <GlobalCallListener />
      
      <Home />
    </>
  );
}