const firebaseConfig = {
    apiKey: "AIzaSyAQ9cA0_Emq_EioTTEEec8RDMhcBZqQwQc",
    authDomain: "vibrasi-50f4e.firebaseapp.com",
    projectId: "vibrasi-50f4e",
    storageBucket: "vibrasi-50f4e.firebasestorage.app",
    messagingSenderId: "886692239716",
    appId: "1:886692239716:web:25da3b7bfad5dafb3d8271"
};

firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();

window.toggleInputType = () => {
    const type = document.getElementById('rentalType').value;
    document.getElementById('oncallSection').style.display = (type === 'daily') ? 'block' : 'none';
    document.getElementById('monthlySection').style.display = (type === 'monthly') ? 'block' : 'none';
};

window.onload = async () => {
    const masterSnapshot = await db.collection("master_harga").get();
    const datalist = document.getElementById("vendorSuggestions");
    masterSnapshot.forEach(doc => {
        const d = doc.data();
        datalist.innerHTML += `<option value="${d.vendor}" data-oncall="${d.oncall}" data-contract="${d.contract}">`;
    });

    // Cek apakah ada foto hasil jepretan dari safety.html
    if (localStorage.getItem('tempPhoto')) {
        const statusElem = document.getElementById('safetyStatus');
        statusElem.innerText = "✅ Foto Tersedia";
        statusElem.style.color = "#27ae60";
    }
};

document.getElementById('kpiForm').onsubmit = async (e) => {
    e.preventDefault();
    
    // Ambil string gambar Base64 dari localStorage
    const photoData = localStorage.getItem('tempPhoto') || null;

    const type = document.getElementById('rentalType').value;
    const name = document.getElementById('vendorName').value;
    const time = parseFloat(document.getElementById('deliveryTime').value) || 0;
    const customer = document.getElementById('customerName').value;

    let finalScore = 0;
    let detailKeterangan = "";

    if (type === 'monthly') {
        const budget = parseFloat(document.getElementById('budgetMonthly').value) || 0;
        const waitingDays = parseFloat(document.getElementById('waitingTime').value) || 0;
        const cycleTime = time + (waitingDays * 24); 
        const targetRitase = cycleTime > 0 ? (720 / cycleTime).toFixed(1) : 0; 
        const costPerRit = targetRitase > 0 ? (budget / targetRitase) : 0;

        finalScore = targetRitase >= 12 ? 100 : (targetRitase >= 8 ? 70 : 40);
        detailKeterangan = `${targetRitase} Rit/Bln (Rp ${Math.round(costPerRit).toLocaleString()}/Rit)`;
    } else {
        const oncall = parseFloat(document.getElementById('hargaOncall').value) || 0;
        const contract = parseFloat(document.getElementById('hargaContract').value) || 0;
        let priceScore = (oncall <= contract) ? 50 : 20;
        let timeScore = (time <= 4) ? 50 : (time <= 8 ? 30 : 10);
        finalScore = priceScore + timeScore;
        detailKeterangan = `Oncall: Rp ${oncall.toLocaleString()}`;
    }

    try {
        // Simpan ke Firestore termasuk field 'photo'
        await db.collection("vendor_kpi").add({
            vendor: name,
            type: type,
            deliveryTime: time,
            customer: customer,
            finalScore: finalScore,
            detail: detailKeterangan,
            photo: photoData, // Data foto disimpan di sini
            timestamp: firebase.firestore.FieldValue.serverTimestamp()
        });
        
        // Hapus foto sementara agar tidak memenuhi memori browser
        localStorage.removeItem('tempPhoto');
        location.href = 'dashboard.html';
    } catch (err) { 
        alert("Gagal simpan: " + err); 
    }
};