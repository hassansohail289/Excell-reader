import React, { useState, useRef } from 'react';
import * as XLSX from 'xlsx';
import { toPng } from 'html-to-image';

const WhatsappPortal = () => {
  const [students, setStudents] = useState([]);
  const [searchId, setSearchId] = useState("");
  const [selectedStudent, setSelectedStudent] = useState(null);
  const cardRef = useRef(null);

  // 1. Auto Read File Logic
  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const workbook = XLSX.read(event.target.result, { type: 'binary' });
      
      // Sari sheets ka data check karna
      const resultSheet = workbook.Sheets["Overall Results"];
      const phoneSheet = workbook.Sheets["T3"] || workbook.Sheets["Data"];
      
      const rawResults = XLSX.utils.sheet_to_json(resultSheet, { range: 4 });
      const rawPhones = XLSX.utils.sheet_to_json(phoneSheet, { range: 2 });

      const merged = rawResults.map(res => {
        const studentID = String(res["Student ID"] || res["ID "] || "").trim();
        const phoneInfo = rawPhones.find(p => String(p["ID "] || p["ID"] || "").trim() === studentID);
        
        return {
          id: studentID,
          name: res["Name"] || res["Student Name "],
          section: res["Unnamed: 2"] || "N/A",
          marks: res,
          phone: phoneInfo ? phoneInfo["Whatsapp Number"] : null
        };
      }).filter(s => s.name);

      setStudents(merged);
      alert("Data Loaded Successfully!");
    };
    reader.readAsBinaryString(file);
  };

  // 2. Search Student Logic
  const findStudent = () => {
    const student = students.find(s => s.id === searchId);
    if (student) {
      setSelectedStudent(student);
    } else {
      alert("Student not found!");
    }
  };

  // 3. Screenshot and Send Logic
  const sendResultCard = async () => {
    if (!cardRef.current) return;

    // Screenshot Lena
    const dataUrl = await toPng(cardRef.current, { cacheBust: true });
    
    // Note: WhatsApp API direct image link support nahi karti browser se
    // Isliye hum text bhejenge aur image aap download karke bhej sakte hain 
    // ya cloud par upload karke uska link bhej sakte hain.
    const msg = `*CONCORDIA COLLEGE KASUR*%0A*Result Card of ${selectedStudent.name}*`;
    window.open(`https://wa.me/${selectedStudent.phone}?text=${msg}`, '_blank');
    
    // Auto download image for manual sending
    const link = document.createElement('a');
    link.download = `Result_${selectedStudent.id}.png`;
    link.href = dataUrl;
    link.click();
  };

  return (
    <div className="min-h-screen bg-slate-100 p-5 md:p-10">
      <div className="max-w-4xl mx-auto space-y-6">
        
        {/* Upload Section */}
        <div className="bg-white p-6 rounded-2xl shadow-md border-t-4 border-blue-600">
          <h2 className="text-xl font-bold mb-4">Step 1: Data Upload</h2>
          <input type="file" onChange={handleFileUpload} className="block w-full text-sm" />
        </div>

        {/* Search Section */}
        <div className="bg-white p-6 rounded-2xl shadow-md flex gap-4">
          <input 
            type="text" 
            placeholder="Enter Roll Number (e.g. 19077)" 
            className="flex-1 p-3 border rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
            value={searchId}
            onChange={(e) => setSearchId(e.target.value)}
          />
          <button onClick={findStudent} className="bg-blue-600 text-white px-8 py-3 rounded-xl font-bold">Search</button>
        </div>

        {/* Result Card Display */}
        {selectedStudent && (
          <div className="space-y-4">
            {/* Is div ka screenshot liya jayega */}
            <div ref={cardRef} className="bg-white p-8 rounded-lg shadow-2xl border border-gray-200 text-center">
              <img src="/logo.png" alt="College Logo" className="w-20 mx-auto mb-2" />
              <h1 className="text-2xl font-black text-blue-900 uppercase">Concordia College Kasur</h1>
              <p className="text-gray-500 font-bold mb-6">PROGRESS REPORT - 2025</p>
              
              <div className="grid grid-cols-2 text-left gap-4 border-b pb-4 mb-4">
                <p><b>Name:</b> {selectedStudent.name}</p>
                <p><b>Roll No:</b> {selectedStudent.id}</p>
                <p><b>Section:</b> {selectedStudent.section}</p>
              </div>

              <table className="w-full text-left border mb-6 text-sm">
                <thead className="bg-gray-100">
                  <tr>
                    <th className="p-2 border">Subject</th>
                    <th className="p-2 border">Obtained</th>
                  </tr>
                </thead>
                <tbody>
                  <tr><td className="p-2 border">Math/Bio</td><td className="p-2 border">{selectedStudent.marks["Math/ Bio/ Com. Geo"]}</td></tr>
                  <tr><td className="p-2 border">Urdu</td><td className="p-2 border">{selectedStudent.marks["Urdu"]}</td></tr>
                  <tr><td className="p-2 border">English</td><td className="p-2 border">{selectedStudent.marks["English"]}</td></tr>
                </tbody>
              </table>

              <div className="flex justify-between font-bold text-lg text-blue-800">
                <span>Total: {selectedStudent.marks["Marks Obtained "]}</span>
                <span>Percentage: {(parseFloat(selectedStudent.marks["%"]) * 100).toFixed(2)}%</span>
              </div>
            </div>

            <button 
              onClick={sendResultCard}
              className="w-full bg-green-600 text-white py-4 rounded-2xl font-black shadow-lg hover:bg-green-700 transition-all"
            >
              GENERATE IMAGE & OPEN WHATSAPP
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default WhatsappPortal;