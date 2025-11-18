export async function validateToken(token: string): Promise<boolean> {
    try {
      const res = await fetch("http://localhost:8000/users/me", {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
  
      return res.ok; // 200 = valid, 401 = invalid
    } catch (err) {
      console.error("Token validation failed:", err);
      return false;
    }
  }
  