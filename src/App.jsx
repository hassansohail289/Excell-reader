import React, { useState } from 'react';
import * as XLSX from 'xlsx';

const DigitalPTMPortal = () => {
  const [students, setStudents] = useState([]);
  const [searchId, setSearchId] = useState("");
  const [loading, setLoading] = useState(false);

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setLoading(true);

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const workbook = XLSX.read(event.target.result, { type: 'binary' });
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json(sheet, { header: 1 });

        let headerIdx = -1;
        for (let i = 0; i < Math.min(rows.length, 5); i++) {
          if (rows[i].includes("NAME") || rows[i].includes("ID")) {
            headerIdx = i;
            break;
          }
        }

        if (headerIdx === -1) {
          alert("Headers nahi mile!");
          setLoading(false);
          return;
        }

        const headers = rows[headerIdx];
        const findCol = (name) => headers.findIndex(h => String(h || "").trim().toUpperCase() === name.toUpperCase());

        // Fixed Columns
        const colName = findCol("NAME");
        const colID = findCol("ID");
        const colWA1 = findCol("WA-1");
        const colWA2 = findCol("WA-2");
        const colTotal = findCol("Total");
        const colPercent = findCol("%");
        const colSection = findCol("SECTION");
        const colClass = findCol("CLASS");

        // --- DYNAMIC SUBJECTS LOGIC ---
        // Wo saare columns jo fixed nahi hain aur khali nahi hain, unhe subjects maan lo
        const fixedIndices = [colName, colID, colWA1, colWA2, colTotal, colPercent, colSection, colClass];
        const subjectIndices = headers.map((h, index) => {
            if (h && !fixedIndices.includes(index)) return index;
            return -1;
        }).filter(idx => idx !== -1);

        const processed = rows.slice(headerIdx + 1).map(row => {
          if (!row[colID]) return null;

          let marksObj = {};
          subjectIndices.forEach(sIdx => {
            const subName = headers[sIdx];
            marksObj[subName] = row[sIdx] || "0";
          });

          return {
            id: String(row[colID]),
            name: row[colName],
            wa1: row[colWA1],
            wa2: row[colWA2],
            section: row[colSection] || "N/A",
            total: row[colTotal],
            percentage: row[colPercent],
            marks: marksObj // Ab isme auto subjects hain
          };
        }).filter(s => s !== null && s.name);

        setStudents(processed);
      } catch (err) {
        alert("File read error!");
      }
      setLoading(false);
    };
    reader.readAsBinaryString(file);
  };

  const sendWhatsApp = (s) => {
    // Dynamic marks report generation
    const report = Object.entries(s.marks)
      .map(([subject, value]) => ` -> ${subject}: ${value}`)
      .join('\n');
    
    const rawPercent = parseFloat(s.percentage);
    const displayPercent = isNaN(rawPercent) ? "N/A" : (rawPercent * 100).toFixed(2) + "%";

    const msg = `*CONCORDIA COLLEGE KASUR*\n*PTM Result Report*\n---\n*Name:* ${s.name}\n*ID:* ${s.id}\n*Section:* ${s.section}\n\n*Marks:*\n${report}\n\n*Total:* ${s.total}\n*Percentage:* ${displayPercent}\n\n_Regards: Admin_`;
    
    const numbers = [s.wa1, s.wa2].filter(n => n && n !== "NaN");
    numbers.forEach((num, i) => {
      const phone = String(num).replace(/[^0-9]/g, "");
      const final = phone.startsWith("92") ? phone : `92${phone}`;
      setTimeout(() => window.open(`https://wa.me/${final}?text=${encodeURIComponent(msg)}`, '_blank'), i * 1000);
    });
  };

  return (
    <div className="min-h-screen bg-slate-100 p-4 md:p-8">
      <div className="max-w-5xl mx-auto bg-white rounded-3xl shadow-2xl overflow-hidden border border-slate-200">
        <div className="bg-[#1e3a8a] p-10 text-white text-center md:text-left">
          <h1 className="text-3xl md:text-4xl font-black italic">Digital PTM Portal</h1>
          <p className="opacity-70 mt-2 font-medium">Concordia College Kasur - 2026</p>
        </div>

        <div className="p-6">
          <div className="flex flex-col md:flex-row gap-4 mb-8">
            <div className="flex-1 p-4 border-2 border-dashed border-blue-200 bg-blue-50 rounded-2xl flex items-center justify-center">
              <input type="file" onChange={handleFileUpload} className="w-full cursor-pointer text-sm" />
            </div>
            <input 
              type="text" 
              placeholder="Search by ID..." 
              className="p-4 border-2 rounded-2xl outline-none focus:border-blue-600 flex-1 font-semibold"
              onChange={(e) => setSearchId(e.target.value)}
            />
          </div>

          <div className="overflow-hidden rounded-2xl border shadow-sm">
            <table className="w-full text-left">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr className="text-xs font-bold text-slate-400 uppercase tracking-widest">
                  <th className="p-4">ID</th>
                  <th className="p-4">STUDENT NAME</th>
                  <th className="p-4 text-center">ACTION</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {students.filter(s => s.id.includes(searchId)).map((s, i) => (
                  <tr key={i} className="hover:bg-blue-50/20 transition">
                    <td className="p-4 font-mono text-slate-400">{s.id}</td>
                    <td className="p-4 font-bold text-slate-700 uppercase">{s.name}</td>
                    <td className="p-4 text-center">
                      <button 
                        onClick={() => sendWhatsApp(s)} 
                        className="bg-[#15803d] hover:bg-[#166534] text-white px-8 py-2.5 rounded-full font-bold shadow-md transition active:scale-95"
                      >
                        Send to Parent
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DigitalPTMPortal;