const zoneTable = {
 "VI":{75:0.300,175:0.375,275:0.450,475:0.500,975:0.600,1275:0.625,2475:0.75,4975:0.940,9975:1.125},
 "V":{75:0.200,175:0.250,275:0.300,475:0.333,975:0.400,1275:0.4167,2475:0.50,4975:0.625,9975:0.750},
 "IV":{75:0.140,175:0.175,275:0.210,475:0.233,975:0.280,1275:0.2917,2475:0.35,4975:0.440,9975:0.525},
 "III":{75:0.0625,175:0.085,275:0.100,475:0.125,975:0.167,1275:0.1875,2475:0.25,4975:0.333,9975:0.450},
 "II":{75:0.0375,175:0.050,275:0.060,475:0.075,975:0.100,1275:0.1125,2475:0.15,4975:0.200,9975:0.270}
};

function generateColumns(){
    let n=document.getElementById("columnTypes").value;
    let div=document.getElementById("columnInputs");
    div.innerHTML="";

    for(let i=0;i<n;i++){
        div.innerHTML+=`
        <div class="field">
        <label>Breadth of column type ${i+1}(m)</label>
        <input class="colbreadth" type="number" step="any"></div>

        <div class="field">
        <label>Depth of column type ${i+1}(m)</label>
        <input class="coldepth" type="number" step="any"></div>

        <div class="field">
        <label>Number of columns of type ${i+1}</label>
        <input class="colCount" type="number" min="0"><br><br></div>

        `;
    }
}


function generateShearX(){
    let n=document.getElementById("shearXcount").value;
    let div=document.getElementById("shearXInputs");
    div.innerHTML="";

    for(let i=0;i<n;i++){
        div.innerHTML+=`
        <div class="field">
        <label>Thickness of shear wall ${i+1} in X(m)</label>
        <input class="sxT" type="number" step="any"></div>
        <div class="field">
        <label>Length of shear wall ${i+1} in X(m)</label>
        <input class="sxL" type="number" step="any"><br><br></div>
        `;
    }
}


function generateShearY(){
    let n=document.getElementById("shearYcount").value;
    let div=document.getElementById("shearYInputs");
    div.innerHTML="";

    for(let i=0;i<n;i++){
        div.innerHTML+=`
        <div class="field">
        <label>Thickness of shear wall ${i+1} in Y(m)</label>
        <input class="syT" type="number" step="any" ></div>
        <div class="field">
        <label>Length of shear wall ${i+1} in Y (m)</label>
        <input class="syL" type="number" step="any"><br><br></div>
        `;
    }
}


function generateInfillX(){
    let n=document.getElementById("infillXcount").value;
    let div=document.getElementById("infillXInputs");
    div.innerHTML="";

    for(let i=0;i<n;i++){
        div.innerHTML+=`
        <div class="field">
        <label>Length of infill wall ${i+1} in X(m)</label>
        <input class="ixL" type="number" step="any"></div>
        <div class="field">
        <label>Thickness of infill wall ${i+1} in X(m)</label>
        <input class="ixT" type="number" step="any"><br><br></div>
        `;
    }
}


function generateInfillY(){
    let n=document.getElementById("infillYcount").value;
    let div=document.getElementById("infillYInputs");
    div.innerHTML="";

    for(let i=0;i<n;i++){
        div.innerHTML+=`
        <div class="field">
        <label>Length of infill wall ${i+1} in Y(m)</label>
        <input class="iyL"type="number" step="any"></div>
        <div class="field">
        <label>Thickness of infill wall ${i+1} in Y(m)</label>
        <input class="iyT" type="number" step="any"><br><br></div>
        `;
    }
}


function getAnh(T,site){
 if(site==="A or B"){ if(T<0.4)return 2.5; if(T<6)return 1/T; return 6/(T*T);}
 if(site==="C"){ if(T<0.6)return 2.5; if(T<6)return 1.5/T; return 9/(T*T);}
 if(site==="D"){ if(T<0.8)return 2.5; if(T<6)return 2/T; return 12/(T*T);}
}

function calculate(){

let zone=document.getElementById("zone").value;
let rp=parseInt(document.getElementById("returnPeriod").value);
let I=parseFloat(document.getElementById("importanceFactor").value);
let W=parseFloat(document.getElementById("seismicWeight").value);
let R=parseFloat(document.getElementById("responseReductionFactor").value);
let site=document.getElementById("siteClass").value;
let H=parseFloat(document.getElementById("height").value);
let planX=parseFloat(document.getElementById("planX").value);
let planY=parseFloat(document.getElementById("planY").value);

let totalPlanArea=planX*planY;
let Z=zoneTable[zone][rp];
// if (!totalPlanArea || !H || !Z || !W || !R) {
//     alert("Please fill all required fields correctly.");
//     return;
// }

let areaColumns = 0;

let breadths = document.querySelectorAll(".colbreadth");
let depths = document.querySelectorAll(".coldepth");
let counts = document.querySelectorAll(".colCount");

for (let i = 0; i < breadths.length; i++) {

    let breadth = parseFloat(breadths[i].value) || 0;
    let depth = parseFloat(depths[i].value) || 0;
    let count = parseInt(counts[i].value) || 0;

    areaColumns += breadth * depth * count;
}


let Pcc=(areaColumns/totalPlanArea)*100;

let extraX=0,areaSX=0;
document.querySelectorAll(".sxT").forEach((e,i)=>{
let t=parseFloat(e.value)|| 0;
let L=parseFloat(document.querySelectorAll(".sxL")[i].value) || 0;
let wallAreaX = t * L;
areaSX += wallAreaX;

let density = (wallAreaX / totalPlanArea) * 100;
extraX += density * (0.2 + (L/H)*(L/H));

});

let extraY = 0, areaSY = 0;

document.querySelectorAll(".syT").forEach((e,i)=>{
    let t = parseFloat(e.value) || 0;
    let L = parseFloat(document.querySelectorAll(".syL")[i].value) || 0;

    let wallAreaY = t * L;
    areaSY += wallAreaY;

    let density = (wallAreaY / totalPlanArea) * 100;
    extraY += density * (0.2 + (L/H)*(L/H));

});

let areaIX=0;
document.querySelectorAll(".ixL").forEach((e,i)=>{
let L=parseFloat(e.value)|| 0;
let T=parseFloat(document.querySelectorAll(".ixT")[i].value)|| 0;
areaIX+=L*T;
});
let PmwX=(areaIX/totalPlanArea)*100;

let areaIY=0;
document.querySelectorAll(".iyL").forEach((e,i)=>{
let L=parseFloat(e.value)|| 0;
let T=parseFloat(document.querySelectorAll(".iyT")[i].value)|| 0;
areaIY+=L*T;
});
let PmwY=(areaIY/totalPlanArea)*100;

let Tx=(0.075*(H**0.75))/Math.sqrt(1+(0.2*Pcc)+extraX+(0.02*PmwX));
let Ty=(0.075*(H**0.75))/Math.sqrt(1+(0.2*Pcc)+extraY+(0.02*PmwY));

let Anhx=getAnh(Tx,site);
let Anhy=getAnh(Ty,site);

let Vx=((Z*I*Anhx)/R)*W;
let Vy=((Z*I*Anhy)/R)*W;

document.getElementById("vx").innerText=Vx.toFixed(2)+ " kN";
document.getElementById("vy").innerText=Vy.toFixed(2)+ " kN";
document.getElementById("tx").innerText=Tx.toFixed(3)+ " S";
document.getElementById("ty").innerText=Ty.toFixed(3)+ " S";
document.getElementById("Anhx").innerText=Anhx.toFixed(4);
document.getElementById("Anhy").innerText=Anhy.toFixed(4);
}
indicator.style.left = "0%";   // Base Shear
indicator.style.left = "50%";  // Distribution



function generateFloors() {

    const num = parseInt(document.getElementById("numFloors").value);
    const area = document.getElementById("floorsInputArea");

    area.innerHTML = "";

    if (!num || num <= 0) return;

    for (let i = 1; i <= num; i++) {

        area.innerHTML += `
            <div class="floor-card">
                <h4>Floor ${i}</h4>

                <label>Height of Floor (m)</label>
                <input type="number" id="height${i}">
                <br>

                <label>Seismic Weight of Floor (kN)</label>
                <input type="number" id="weight${i}">
            </div>
        `;
    }
}


function calculateDistribution() {

    const num = parseInt(document.getElementById("numFloors").value);
    const Vbx = parseFloat(document.getElementById("baseShearX").value);
    const Vby = parseFloat(document.getElementById("baseShearY").value);

    if (!num || !Vbx || !Vby) {
        alert("Please fill all inputs.");
        return;
    }

    let sum = 0;

    for (let i = 1; i <= num; i++) {

        const h = parseFloat(document.getElementById(`height${i}`).value);
        const w = parseFloat(document.getElementById(`weight${i}`).value);

        if (!h || !w) {
            alert("Fill all floor data.");
            return;
        }

        sum += w * Math.pow(h, 2);
    }

    let results = "";

    for (let i = 1; i <= num; i++) {

        const h = parseFloat(document.getElementById(`height${i}`).value);
        const w = parseFloat(document.getElementById(`weight${i}`).value);

        const Qi_x = ((w * Math.pow(h, 2)) / sum) * Vbx;
        const Qi_y = ((w * Math.pow(h, 2)) / sum) * Vby;

        results += `
            <div class="result-card">
                <strong>Floor ${i}</strong><br>
                Qi (X) = ${Qi_x.toFixed(2)} kN<br>
                Qi (Y) = ${Qi_y.toFixed(2)} kN
            </div>
        `;
    }

    document.getElementById("resultsArea").innerHTML = results;
}



