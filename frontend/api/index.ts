import axios from "axios";

const API_URL = "http://localhost:5000/api";

export const fetchEmails = async () => {
  const res = await axios.get(`${API_URL}/emails`);
  return res.data;
};

export const searchEmails = async (query: string) => {
  const res = await axios.get(`${API_URL}/emails/search?q=${query}`);
  return res.data;
};
