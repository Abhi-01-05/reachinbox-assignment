import React from "react";

interface EmailListProps {
  emails: any[];
  onSelect: (email: any) => void;
}

const EmailList: React.FC<EmailListProps> = ({ emails, onSelect }) => {
  return (
    <ul className="divide-y divide-gray-200">
      {emails.map((email, index) => (
        <li
          key={index}
          onClick={() => onSelect(email)}
          className="p-2 hover:bg-gray-100 cursor-pointer rounded-lg"
        >
          <p className="font-medium">{email.subject || "(No Subject)"}</p>
          <p className="text-sm text-gray-600">
            From: {email.from?.text || "Unknown"}
          </p>
          <p className="text-xs text-gray-400">
            Category: {email.category || "Uncategorized"}
          </p>
        </li>
      ))}
    </ul>
  );
};

export default EmailList;
