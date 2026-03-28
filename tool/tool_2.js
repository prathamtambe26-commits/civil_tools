/* =========================================================
   tool_2.js  –  Dynamic Analysis Base Shear (IS 1893:2025)
   Response Spectrum Method with SRSS modal combination
   ========================================================= */

const zoneTable2 = {
    "VI": {75:0.300,175:0.375,275:0.450,475:0.500,975:0.600,1275:0.625,2475:0.750,4975:0.940,9975:1.125},
    "V":  {75:0.200,175:0.250,275:0.300,475:0.333,975:0.400,1275:0.4167,2475:0.500,4975:0.625,9975:0.750},
    "IV": {75:0.140,175:0.175,275:0.210,475:0.233,975:0.280,1275:0.2917,2475:0.350,4975:0.440,9975:0.525},
    "III":{75:0.0625,175:0.085,275:0.100,475:0.125,975:0.167,1275:0.1875,2475:0.250,4975:0.333,9975:0.450},
    "II": {75:0.0375,175:0.050,275:0.060,475:0.075,975:0.100,1275:0.1125,2475:0.150,4975:0.200,9975:0.270}
};

function getSaG(T, site) {
    if (site === "A or B") {
        if (T < 0.4) return 2.5;
        if (T < 6)   return 1 / T;
        return 6 / (T * T);
    }
    if (site === "C") {
        if (T < 0.6) return 2.5;
        if (T < 6)   return 1.5 / T;
        return 9 / (T * T);
    }
    if (site === "D") {
        if (T < 0.8) return 2.5;
        if (T < 6)   return 2 / T;
        return 12 / (T * T);
    }
    return 2.5;
}

let _n = 0, _k = 0;

/* ── Generate dynamic input matrix ── */
function generateInputMatrix() {
    const n = parseInt(document.getElementById('numFloors').value);
    const k = parseInt(document.getElementById('numModes').value);

    if (!n || n < 1 || n > 50 || !k || k < 1 || k > 15) {
        alert("Enter a valid number of floors (1–50) and modes (1–15).");
        return;
    }

    _n = n;
    _k = k;

    /* Natural period inputs */
    let periodHTML = '';
    for (let m = 1; m <= k; m++) {
        periodHTML += `
        <div class="field">
            <label>T<sub>${m}</sub> — Mode ${m} (s)</label>
            <input type="number" id="period_${m}" step="any" min="0" placeholder="e.g. ${(0.9/m).toFixed(3)}">
        </div>`;
    }
    document.getElementById('periodGrid').innerHTML = periodHTML;
    document.getElementById('periodSection').style.display = 'block';

    /* Modal matrix table – floors from roof (n) down to 1 */
    let thCells = `<th>Floor</th><th>W<sub>i</sub> (kN)</th>`;
    for (let m = 1; m <= k; m++) {
        thCells += `<th>φ<sub>i${m}</sub></th>`;
    }

    let rows = '';
    for (let i = n; i >= 1; i--) {
        let tdCells = `
            <td class="matrix-floor-label">${i}${i === n ? '<br><small>Roof</small>' : ''}</td>
            <td><input type="number" id="weight_${i}" step="any" min="0" placeholder="kN"></td>`;
        for (let m = 1; m <= k; m++) {
            tdCells += `<td><input type="number" id="phi_${m}_${i}" step="any" placeholder="φ"></td>`;
        }
        rows += `<tr>${tdCells}</tr>`;
    }

    document.getElementById('modalMatrixTable').innerHTML =
        `<thead><tr>${thCells}</tr></thead><tbody>${rows}</tbody>`;
    document.getElementById('modalDataSection').style.display = 'block';

    /* scroll into view */
    document.getElementById('modalDataSection').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

/* ── Main calculation ── */
function calculateDynamic() {
    if (!_n || !_k) {
        alert("Please click Generate first to create the input matrix.");
        return;
    }

    const n = _n, k = _k;
    const zone = document.getElementById('zone').value;
    const rp   = parseInt(document.getElementById('returnPeriod').value);
    const I    = parseFloat(document.getElementById('importanceFactor').value);
    const R    = parseFloat(document.getElementById('responseReductionFactor').value);
    const site = document.getElementById('siteClass').value;
    const Z    = zoneTable2[zone][rp];

    if (!Z || !I || !R) {
        alert("Please fill in all seismic parameters.");
        return;
    }

    /* Gather floor weights */
    const W = new Array(n + 1).fill(0);
    for (let i = 1; i <= n; i++) {
        W[i] = parseFloat(document.getElementById(`weight_${i}`).value) || 0;
        if (W[i] <= 0) { alert(`Floor ${i} weight must be > 0.`); return; }
    }

    /* Gather periods and mode shapes */
    const T   = new Array(k + 1).fill(0);
    const phi = Array.from({ length: k + 1 }, () => new Array(n + 1).fill(0));

    for (let m = 1; m <= k; m++) {
        T[m] = parseFloat(document.getElementById(`period_${m}`).value) || 0;
        if (T[m] <= 0) { alert(`Mode ${m} period must be > 0.`); return; }
        for (let i = 1; i <= n; i++) {
            phi[m][i] = parseFloat(document.getElementById(`phi_${m}_${i}`).value) || 0;
        }
    }

    /* Sa/g and Ah per mode */
    const SaG = new Array(k + 1).fill(0);
    const Ah  = new Array(k + 1).fill(0);
    for (let m = 1; m <= k; m++) {
        SaG[m] = getSaG(T[m], site);
        Ah[m]  = (Z * I * SaG[m]) / R;
    }

    /* Modal participation factor: Pk = Σ(Wi·φik) / Σ(Wi·φik²)
       Modal mass: Mk = [Σ(Wi·φik)]² / Σ(Wi·φik²)            */
    const Pk = new Array(k + 1).fill(0);
    const Mk = new Array(k + 1).fill(0);
    for (let m = 1; m <= k; m++) {
        let num = 0, den = 0;
        for (let i = 1; i <= n; i++) {
            num += W[i] * phi[m][i];
            den += W[i] * phi[m][i] * phi[m][i];
        }
        if (den !== 0) {
            Pk[m] = num / den;
            Mk[m] = (num * num) / den;
        }
    }

    /* Floor force in each mode: Qik = Ahk · φik · Pk · Wi */
    const Qik = Array.from({ length: k + 1 }, () => new Array(n + 1).fill(0));
    for (let m = 1; m <= k; m++) {
        for (let i = 1; i <= n; i++) {
            Qik[m][i] = Ah[m] * phi[m][i] * Pk[m] * W[i];
        }
    }

    /* Storey shear in each mode (cumulative from top down to floor i) */
    const Vik = Array.from({ length: k + 1 }, () => new Array(n + 1).fill(0));
    for (let m = 1; m <= k; m++) {
        let cum = 0;
        for (let i = n; i >= 1; i--) {
            cum += Qik[m][i];
            Vik[m][i] = cum;
        }
    }

    /* SRSS combination of storey shears */
    const Vi = new Array(n + 1).fill(0);
    for (let i = 1; i <= n; i++) {
        let sum = 0;
        for (let m = 1; m <= k; m++) sum += Vik[m][i] ** 2;
        Vi[i] = Math.sqrt(sum);
    }

    /* Design lateral force at each floor derived from SRSS storey shears */
    const Qi = new Array(n + 1).fill(0);
    for (let i = n; i >= 1; i--) {
        Qi[i] = (i === n) ? Vi[i] : Vi[i] - Vi[i + 1];
    }

    const VB = Vi[1]; /* Base shear = storey shear at floor 1 */

    /* Stash results and render */
    window._dynResults = { n, k, W, T, SaG, Ah, Pk, Mk, Qik, Vik, Vi, Qi, VB, Z, I, R, zone, site };
    renderResults();

    /* Show Results section */
    document.getElementById('resultsSection').style.display = 'block';
    document.getElementById('resultsSection').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/* ── Render results into Tab 2 ── */
function renderResults() {
    const r = window._dynResults;
    if (!r) return;
    const { n, k, W, T, SaG, Ah, Pk, Mk, Qik, Vik, Vi, Qi, VB } = r;

    const totalW = W.slice(1).reduce((a, b) => a + b, 0);

    /* ── Summary boxes ── */
    const summaryHTML = `
    <div class="result-summary-boxes">
        <div class="rsb-item">
            <div class="rsb-label">Design Base Shear V<sub>B</sub></div>
            <div class="rsb-value text-gradient">${VB.toFixed(2)} <span class="rsb-unit">kN</span></div>
        </div>
        <div class="rsb-item">
            <div class="rsb-label">Modes Considered</div>
            <div class="rsb-value">${k}</div>
        </div>
        <div class="rsb-item">
            <div class="rsb-label">Total Seismic Weight</div>
            <div class="rsb-value">${totalW.toFixed(1)} <span class="rsb-unit">kN</span></div>
        </div>
    </div>`;

    /* ── Modal parameters table ── */
    let modalRows = '';
    for (let m = 1; m <= k; m++) {
        const massPct = totalW > 0 ? ((Mk[m] / totalW) * 100).toFixed(1) : '—';
        modalRows += `<tr>
            <td>${m}</td>
            <td>${T[m].toFixed(3)}</td>
            <td>${SaG[m].toFixed(3)}</td>
            <td>${Ah[m].toFixed(4)}</td>
            <td>${Mk[m].toFixed(1)}</td>
            <td>${massPct}%</td>
            <td>${Pk[m].toFixed(4)}</td>
        </tr>`;
    }

    const modalTableHTML = `
    <div class="dist-results-area">
        <div class="result-section-label">Modal Parameters</div>
        <div class="table-scroll-wrap">
        <table>
            <thead><tr>
                <th>Mode</th>
                <th>T (s)</th>
                <th>S<sub>a</sub>/g</th>
                <th>A<sub>h</sub></th>
                <th>M<sub>k</sub> (kN)</th>
                <th>Mass %</th>
                <th>P<sub>k</sub></th>
            </tr></thead>
            <tbody>${modalRows}</tbody>
        </table>
        </div>
    </div>`;

    /* ── Floor distribution table ── */
    let modeHeaders = '';
    for (let m = 1; m <= k; m++) {
        modeHeaders += `<th>V<sub>${m}</sub> (kN)</th>`;
    }

    let floorRows = '';
    for (let i = n; i >= 1; i--) {
        let modalCells = '';
        for (let m = 1; m <= k; m++) {
            modalCells += `<td>${Vik[m][i].toFixed(2)}</td>`;
        }
        floorRows += `<tr>
            <td>${i === n ? `${i} <small>(Roof)</small>` : i}</td>
            <td>${W[i].toFixed(1)}</td>
            ${modalCells}
            <td class="highlight-cell">${Vi[i].toFixed(2)}</td>
            <td class="highlight-qi">${Qi[i].toFixed(2)}</td>
        </tr>`;
    }
    floorRows += `<tr class="total-row">
        <td colspan="${2 + k}"><strong>Base Shear V<sub>B</sub></strong></td>
        <td class="highlight-cell"><strong>${VB.toFixed(2)}</strong></td>
        <td>—</td>
    </tr>`;

    const floorTableHTML = `
    <div class="dist-results-area" style="margin-top:24px">
        <div class="result-section-label">Floor Force Distribution (SRSS)</div>
        <p style="font-size:0.8rem; color:var(--text-muted); margin-bottom:10px;">
            V<sub>1..k</sub> = storey shear per mode &nbsp;|&nbsp;
            V<sub>i</sub> = SRSS combined storey shear &nbsp;|&nbsp;
            <strong style="color:var(--accent-light)">Q<sub>i</sub> = design lateral force at floor</strong>
        </p>
        <div class="table-scroll-wrap">
        <table>
            <thead><tr>
                <th>Floor</th>
                <th>W<sub>i</sub> (kN)</th>
                ${modeHeaders}
                <th>V<sub>i</sub> SRSS (kN)</th>
                <th>Q<sub>i</sub> (kN)</th>
            </tr></thead>
            <tbody>${floorRows}</tbody>
        </table>
        </div>
    </div>`;

    document.getElementById('resultsContent').innerHTML = summaryHTML + modalTableHTML + floorTableHTML;
}
