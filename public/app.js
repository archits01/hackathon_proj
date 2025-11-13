let authToken = localStorage.getItem('authToken');

document.addEventListener('DOMContentLoaded', function() {
    if (authToken) {
        showMainContent();
        loadAllSamples();
    }
    
    document.getElementById('loginForm').addEventListener('submit', function(e) {
        e.preventDefault();
        login();
    });
    
    document.getElementById('registerForm').addEventListener('submit', function(e) {
        e.preventDefault();
        register();
    });
    
    document.getElementById('sampleForm').addEventListener('submit', function(e) {
        e.preventDefault();
        addSample();
    });
});

function showLogin() {
    document.getElementById('loginTab').classList.add('active');
    document.getElementById('registerTab').classList.remove('active');
    document.getElementById('loginForm').style.display = 'block';
    document.getElementById('registerForm').style.display = 'none';
}

function showRegister() {
    document.getElementById('registerTab').classList.add('active');
    document.getElementById('loginTab').classList.remove('active');
    document.getElementById('registerForm').style.display = 'block';
    document.getElementById('loginForm').style.display = 'none';
}

async function login() {
    const credentials = {
        username: document.getElementById('loginUsername').value,
        password: document.getElementById('loginPassword').value
    };

    try {
        const response = await fetch('/api/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(credentials)
        });

        const data = await response.json();

        if (response.ok) {
            authToken = data.token;
            localStorage.setItem('authToken', authToken);
            localStorage.setItem('user', JSON.stringify(data.user));
            showMainContent();
            loadAllSamples();
        } else {
            alert('Error: ' + data.message);
        }
    } catch (error) {
        alert('Error logging in: ' + error.message);
    }
}

async function register() {
    const userData = {
        username: document.getElementById('registerUsername').value,
        email: document.getElementById('registerEmail').value,
        password: document.getElementById('registerPassword').value,
        role: document.getElementById('registerRole').value
    };

    try {
        const response = await fetch('/api/register', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(userData)
        });

        const data = await response.json();

        if (response.ok) {
            alert('Registration successful! Please login.');
            showLogin();
        } else {
            alert('Error: ' + data.message);
        }
    } catch (error) {
        alert('Error registering: ' + error.message);
    }
}

function showMainContent() {
    const user = JSON.parse(localStorage.getItem('user'));
    document.getElementById('authSection').style.display = 'none';
    document.getElementById('userInfo').style.display = 'block';
    document.getElementById('mainContent').style.display = 'block';
    document.getElementById('username').textContent = user.username;
    document.getElementById('userRole').textContent = user.role;
}

function logout() {
    localStorage.removeItem('authToken');
    localStorage.removeItem('user');
    authToken = null;
    document.getElementById('authSection').style.display = 'block';
    document.getElementById('userInfo').style.display = 'none';
    document.getElementById('mainContent').style.display = 'none';
}

async function addSample() {
    const sampleData = {
        sampleId: document.getElementById('sampleId').value,
        patientId: document.getElementById('patientId').value,
        experimentId: document.getElementById('experimentId').value,
        sampleType: document.getElementById('sampleType').value,
        collectionDate: document.getElementById('collectionDate').value,
        storageLocation: document.getElementById('storageLocation').value,
        temperature: document.getElementById('temperature').value,
        volume: document.getElementById('volume').value
    };

    try {
        const response = await fetch('/api/samples', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${authToken}`
            },
            body: JSON.stringify(sampleData)
        });

        if (response.ok) {
            alert('Sample added successfully!');
            document.getElementById('sampleForm').reset();
            loadAllSamples();
        } else {
            const error = await response.json();
            alert('Error: ' + error.message);
        }
    } catch (error) {
        alert('Error adding sample: ' + error.message);
    }
}

async function loadAllSamples() {
    try {
        const response = await fetch('/api/samples', {
            headers: {
                'Authorization': `Bearer ${authToken}`
            }
        });
        const samples = await response.json();
        displaySamples(samples);
    } catch (error) {
        alert('Error loading samples: ' + error.message);
    }
}

async function searchSamples() {
    const patient = document.getElementById('searchPatient').value;
    const experiment = document.getElementById('searchExperiment').value;
    const type = document.getElementById('searchType').value;
    
    let url = '/api/samples/search?';
    if (patient) url += `patient=${patient}&`;
    if (experiment) url += `experiment=${experiment}&`;
    if (type) url += `type=${type}&`;

    try {
        const response = await fetch(url, {
            headers: {
                'Authorization': `Bearer ${authToken}`
            }
        });
        const samples = await response.json();
        displaySamples(samples);
    } catch (error) {
        alert('Error searching samples: ' + error.message);
    }
}

function displaySamples(samples) {
    const tbody = document.getElementById('samplesBody');
    tbody.innerHTML = '';

    if (samples.length === 0) {
        tbody.innerHTML = '<tr><td colspan="9">No samples found</td></tr>';
        return;
    }

    samples.forEach(sample => {
        const row = document.createElement('tr');
        const date = new Date(sample.collectionDate).toLocaleDateString();
        
        row.innerHTML = `
            <td>${sample.sampleId}</td>
            <td>${sample.patientId}</td>
            <td>${sample.experimentId}</td>
            <td>${sample.sampleType}</td>
            <td>${date}</td>
            <td>${sample.storageLocation}</td>
            <td class="status-${sample.status}">${sample.status}</td>
            <td>${sample.createdBy}</td>
            <td>
                <button class="view-history-btn" onclick="showCustodyHistory('${sample._id}')">
                    View History
                </button>
            </td>
        `;
        
        tbody.appendChild(row);
    });
}

async function showCustodyHistory(sampleId) {
    try {
        const response = await fetch('/api/samples', {
            headers: {
                'Authorization': `Bearer ${authToken}`
            }
        });
        const samples = await response.json();
        const sample = samples.find(s => s._id === sampleId);
        
        if (sample && sample.custodyChain) {
            let historyHtml = '<div class="custody-history"><h4>Custody Chain History</h4>';
            sample.custodyChain.forEach(entry => {
                const date = new Date(entry.timestamp).toLocaleString();
                historyHtml += `
                    <div class="custody-entry">
                        <strong>${entry.action}</strong> by ${entry.handler}<br>
                        <small>${date}</small><br>
                        ${entry.notes ? `<em>${entry.notes}</em>` : ''}
                    </div>
                `;
            });
            historyHtml += '</div>';
            
            const newWindow = window.open('', '_blank', 'width=600,height=400');
            newWindow.document.write(`
                <html>
                    <head><title>Custody History - ${sample.sampleId}</title></head>
                    <body style="font-family: Arial, sans-serif; padding: 20px;">
                        <h2>Sample: ${sample.sampleId}</h2>
                        ${historyHtml}
                        <button onclick="window.close()" style="margin-top: 20px; padding: 10px;">Close</button>
                    </body>
                </html>
            `);
        }
    } catch (error) {
        alert('Error loading custody history: ' + error.message);
    }
}