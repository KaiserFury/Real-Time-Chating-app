import { useContext, useEffect, useState } from "react";
import { io } from "socket.io-client";
import { AuthContext } from "../context/AuthContext.js";

export function useSocket() {
  const { user } = useContext(AuthContext);
  const [connection, setConnection] = useState(null);

  useEffect(() => {
    if (!user) return;

    // Calling io() with no URL connects to the page's own origin —
    // correct in production (Express serves both API and frontend on
    // the same origin) and in local dev via the Vite proxy.
    const socket = io({
      withCredentials: true,
    });

    socket.on("connect_error", (err) => {
      console.error("Socket connection rejected:", err.message);
    });

    const connected = () => setConnection({ user, socket });
    socket.on("connect", connected);

    return () => {
      socket.off("connect", connected);
      socket.disconnect();
    };
  }, [user]);

  return connection?.user === user ? connection.socket : null;
}
