import express from "express";
import axios from "axios";
import dotenv from "dotenv";

dotenv.config();

const app = express();

const PORT = 3000;

const AUTH_URL = "http://4.224.186.213/evaluation-service/auth";

const NOTIFICATION_URL = "http://4.224.186.213/evaluation-service/notifications";

async function getToken() {
  const response = await axios.post(
    AUTH_URL,
    {
      email: process.env.EMAIL,
      name: process.env.NAME,
      rollNo: process.env.ROLLNO,
      accessCode: process.env.ACCESS_CODE,
      clientID: process.env.CLIENT_ID,
      clientSecret: process.env.CLIENT_SECRET,
    },
    {
      headers: {
        "Content-Type": "application/json",
      },
    },
  );

  return response.data.access_token;
}


async function getNotifications(token) {
  const response = await axios.get(NOTIFICATION_URL, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  return response.data.notifications;
}


function calculateScore(notification) {
  const weights = { Placement: 3, Result: 2, Event: 1, };

  const typeWeight = weights[notification.Type] || 0;

  const ageMinutes = (Date.now() - new Date(notification.Timestamp)) / 60000;

  return typeWeight * 100000 - ageMinutes;
}



app.get("/", async (req, res) => {
  try {
    const token = await getToken();

    const notifications = await getNotifications(token);

    notifications.sort((a, b) => calculateScore(b) - calculateScore(a));

    const top10 = notifications.slice(0, 10);

    res.json({
      total: notifications.length,

      top10,
    });
  } catch (err) {
    console.log(err.response?.data);

    res.status(500).json({
      error: err.response?.data || err.message,
    });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on ${PORT}`);
});
