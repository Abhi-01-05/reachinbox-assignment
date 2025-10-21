import React, { useEffect, useState } from "react";
import EmailList from "./components/EmailList";
import EmailDetail from "./components/EmailDetail";
import SearchBar from "./components/SearchBar";
import { fetchEmails, searchEmails } from "./api";

const App: React.FC = () => {
  const [emails, setEmails] = useState<any[]>([]);
  const [selectedEmail, setSelectedEmail] = useState<any | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const loadEmails = async () => {
      try {
        const data = await fetchEmails();
        setEmails(data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    loadEmails();
  }, []);

  const handleSearch = async (query: string) => {
    if (!query) return;
    setLoading(true);
    try {
      const data = await searchEmails(query);
      setEmails(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4 text-gray-900">
      <h1 className="text-2xl font-semibold mb-4 text-center">📬 ReachInbox Onebox</h1>
      <SearchBar onSearch={handleSearch} />
      <div className="flex mt-4 gap-4">
        <div className="w-1/3 bg-white rounded-xl shadow-md p-2">
          {loading ? (
            <p className="text-center">Loading emails...</p>
          ) : (
            <EmailList emails={emails} onSelect={setSelectedEmail} />
          )}
        </div>
        <div className="flex-1 bg-white rounded-xl shadow-md p-4">
          {selectedEmail ? (
            <EmailDetail email={selectedEmail} />
          ) : (
            <p className="text-center text-gray-500">Select an email to view details</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default App;
