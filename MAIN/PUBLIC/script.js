"use strict";

// Fictional market simulator. Every turn represents one month.
const START_YEAR = 2000;
const TOTAL_MONTHS = 300;
const STARTING_CASH = 10000;
const money = n => new Intl.NumberFormat("en-US", {style:"currency",currency:"USD",maximumFractionDigits:2}).format(n);
const clampMoney = n => Math.max(0, Math.round((n + Number.EPSILON) * 100) / 100);
const roundShares = n => Math.round(n * 1e8) / 1e8;
const $ = id => document.getElementById(id);

const investments = {
  savings: {name:"Savings Account",risk:"Low",baseReturn:.01,volatility:0,special:"Always grows 1% per month."},
  indexFund: {name:"Index Fund",risk:"Medium",baseReturn:.03,volatility:.02,special:"Diversified fund influenced by the broad stock market."},
  realEstate: {name:"Real Estate",risk:"Medium",baseReturn:.04,volatility:.05,lockTurns:5,special:"Each purchase is locked for five turns, except emergency liquidation."},
  crypto: {name:"Crypto",risk:"Very High",baseReturn:.10,volatility:.25,crashChance:.10,special:"10% chance of a -50% crash per month. Fictional asset available from 2000."},
  jewelry: {name:"Jewelry",risk:"Very High",baseReturn:.15,volatility:.30,special:"High-risk collectible assets, sensitive to gold and market swings."},
  gold: {name:"Gold",risk:"Medium",baseReturn:.04,volatility:.03,special:"Often moves opposite to broad stocks in this game."}
};

// Starting prices and future returns are fictional, not historical stock data.
// availableYear prevents companies founded / first publicly traded later from appearing too early.
const companies = [
 ["AAPL","Apple","Technology",.25,2000], ["MSFT","Microsoft","Technology",.20,2000],
 ["JPM","JPMorgan Chase","Finance",.22,2000], ["GOOG","Alphabet (Google)","Technology",.25,2004],
 ["DODGE","Dodge Motors (fictional listing)","Automotive",.28,2000],
 ["NFLX","Netflix","Entertainment",.30,2002], ["WMT","Walmart","Retail",.10,2000],
 ["GHOSTBUSTERS","Ghostbusters Inc. (fictional)","Entertainment",.20,2000,1999],
 ["TSLA","Tesla","Automotive",.30,2010], ["XOM","ExxonMobil","Energy",.15,2000],
 ["LMT","Lockheed Martin","Aerospace",.25,2000], ["AMZN","Amazon","E-commerce",.25,2000],
 ["DAL","Delta Air Lines","Airlines",.20,2000], ["DIS","Disney","Entertainment",.18,2000],
 ["BA","Boeing","Aerospace",.25,2000], ["SP500","S&P 500 (fictional tracker)","Index",.12,2000],
 // 20 additional famous companies
 ["NVDA","NVIDIA","Technology",.32,2000], ["INTC","Intel","Technology",.23,2000],
 ["IBM","IBM","Technology",.16,2000], ["CSCO","Cisco","Technology",.25,2000],
 ["ORCL","Oracle","Technology",.22,2000], ["ADBE","Adobe","Technology",.24,2000],
 ["PYPL","PayPal","Finance",.27,2002], ["V","Visa","Finance",.16,2008],
 ["MA","Mastercard","Finance",.17,2006], ["BAC","Bank of America","Finance",.24,2000],
 ["KO","Coca-Cola","Consumer Goods",.12,2000], ["PEP","PepsiCo","Consumer Goods",.12,2000],
 ["MCD","McDonald's","Restaurants",.14,2000], ["NKE","Nike","Retail",.20,2000],
 ["HD","Home Depot","Retail",.18,2000], ["COST","Costco","Retail",.15,2000],
 ["PFE","Pfizer","Healthcare",.17,2000], ["JNJ","Johnson & Johnson","Healthcare",.13,2000],
 ["META","Meta (Facebook)","Technology",.29,2012], ["UBER","Uber","Transportation",.32,2019]
];
const companyData = Object.fromEntries(companies.map(([ticker,name,sector,volatility,availableYear,deathYear]) => [ticker,{
  ticker,name,sector,volatility,availableYear,deathYear:deathYear||null,currentPrice:100,
  prices:{"2000-01":100},events:{}
}]));
// Historical bankruptcy in original prototype: keep this fictional company unavailable.
companyData.GHOSTBUSTERS.currentPrice=0;
companyData.GHOSTBUSTERS.prices["2000-01"]=0;
function gameOver() {
    const video = document.getElementById("1201.mp4");

    video.style.display = "block";
    video.play();
}//CREDITS RIGHT HERE BTW rannvi
const investingQuotes = [
  {quote:"The stock market is a device for transferring money from the impatient to the patient.",by:"Commonly attributed to Warren Buffett"},
  {quote:"Know what you own, and know why you own it.",by:"Peter Lynch"},
  {quote:"The four most dangerous words in investing are: This time it's different.",by:"Commonly attributed to Sir John Templeton"},
  {quote:"Price is what you pay. Value is what you get.",by:"Warren Buffett"},
  {quote:"In investing, what is comfortable is rarely profitable.",by:"Robert Arnott"},
  {quote:"The individual investor should act consistently as an investor and not as a speculator.",by:"Benjamin Graham"},
  {quote:"Risk comes from not knowing what you're doing.",by:"Commonly attributed to Warren Buffett"},
  {quote:"The biggest risk of all is not taking one.",by:"Mellody Hobson"}
];

let game;
function resetState() {
  game={turn:1,completedMonths:0,year:START_YEAR,month:1,cash:STARTING_CASH,
    holdings:Object.fromEntries(Object.keys(companyData).map(t=>[t,0])),
    portfolio:Object.fromEntries(Object.keys(investments).map(k=>[k,0])),
    realEstateLots:[],marketMood:"neutral",ended:false,pendingChoice:false,carBroken:false};
  Object.values(companyData).forEach(c=>{c.currentPrice=c.deathYear&&c.deathYear<=START_YEAR?0:100;c.prices={"2000-01":c.currentPrice};c.events={};});
}
const simKey=()=>`${game.year}-${String(game.month).padStart(2,"0")}`;
const simDate=()=>new Date(Date.UTC(game.year,game.month-1,1)).toLocaleString("en-US",{month:"long",year:"numeric",timeZone:"UTC"});
const isAvailable=c=>game.year>=c.availableYear && !(c.deathYear && game.year>=c.deathYear) && c.currentPrice>0;
const ownedStockValue=()=>Object.entries(game.holdings).reduce((sum,[t,shares])=>sum+shares*companyData[t].currentPrice,0);
const portfolioValue=()=>Object.values(game.portfolio).reduce((a,b)=>a+b,0)+ownedStockValue();
const netWorth=()=>game.cash+portfolioValue();
function logEvent(msg){const p=document.createElement("p");p.textContent=`${simDate()}: ${msg}`;$("eventLog").prepend(p);while($("eventLog").children.length>100)$("eventLog").lastElementChild.remove();}
function notice(msg){$("notice").textContent=msg;$("notice").classList.remove("hidden");}
function clearNotice(){$("notice").classList.add("hidden");}
function updateUI(){
 $("gameDate").textContent=simDate();$("turn").textContent=`${Math.min(game.completedMonths+1,TOTAL_MONTHS)} / ${TOTAL_MONTHS}`;
 $("cash").textContent=money(game.cash);$("portfolioValue").textContent=money(portfolioValue());$("netWorth").textContent=money(netWorth());
 $("marketMood").textContent=`Market mood: ${game.marketMood[0].toUpperCase()+game.marketMood.slice(1)}`;
 for(const [key,val] of Object.entries(game.portfolio)){const el=$("alloc-"+key);if(el)el.textContent=money(val);}
 $("nextTurnBtn").disabled=game.ended||game.pendingChoice;
 document.querySelectorAll(".trade-control").forEach(el=>el.disabled=game.ended||game.pendingChoice);
 if(!$("stocksPanel").classList.contains("hidden"))renderStocksList();
}

function finishGame(message){game.ended=true;game.pendingChoice=false;$("choicePanel").classList.add("hidden");notice(message);logEvent(message);updateUI();gameOver();}
function checkBankruptcy(){if(netWorth()<=.005){game.cash=0;finishGame("GAME OVER — You have no remaining cash or investments.");return true;}return false;}
function validAmount(raw){const value=Number(raw);return Number.isFinite(value)&&value>0?Math.round(value*100)/100:0;}
function invest(key,amt){
 if(game.ended||game.pendingChoice)return;
 if(!investments[key]||amt<=0){notice("Enter a positive dollar amount.");return;}
 if(amt>game.cash+.001){notice("Not enough cash to make this investment.");return;}
 game.cash=clampMoney(game.cash-amt);game.portfolio[key]+=amt;
 if(key==="realEstate")game.realEstateLots.push({value:amt,unlockAfter:game.completedMonths+5});
 logEvent(`Invested ${money(amt)} in ${investments[key].name}.`);clearNotice();updateUI();
}
function sell(key,amt){
 if(game.ended||game.pendingChoice)return;
 if(!investments[key]||amt<=0){notice("Enter a positive dollar amount.");return;}
 if(amt>game.portfolio[key]+.001){notice("You cannot sell more than you own.");return;}
 if(key==="realEstate"){
   let remaining=amt;
   for(const lot of game.realEstateLots){if(game.completedMonths<lot.unlockAfter)continue;const taken=Math.min(lot.value,remaining);lot.value-=taken;remaining-=taken;if(remaining<=.001)break;}
   if(remaining>.001){notice("Not enough unlocked real estate. Each purchase is locked for five months.");return;}
   game.realEstateLots=game.realEstateLots.filter(l=>l.value>.001);
 }
 game.portfolio[key]=clampMoney(game.portfolio[key]-amt);game.cash=clampMoney(game.cash+amt);
 logEvent(`Sold ${money(amt)} of ${investments[key].name}.`);clearNotice();updateUI();
}
function buyStock(ticker,amount){
 const c=companyData[ticker];if(!c||!isAvailable(c)){notice("That stock is not available in this year.");return;}
 if(!amount||amount>game.cash+.001){notice("Enter a valid amount no greater than your available cash.");return;}
 const shares=roundShares(amount/c.currentPrice);
 if(shares<=0){notice("Amount too small to purchase shares.");return;}
 game.cash=clampMoney(game.cash-amount);game.holdings[ticker]+=shares;
 logEvent(`Bought ${shares.toFixed(4)} shares of ${ticker} for ${money(amount)}.`);clearNotice();updateUI();
}
function sellStock(ticker,amount){
 const c=companyData[ticker];const total=game.holdings[ticker]*c.currentPrice;
 if(!amount||!c.currentPrice||amount>total+.01){notice("You cannot sell more stock than you own.");return;}
 const shares=amount>=total-.01?game.holdings[ticker]:Math.min(game.holdings[ticker],roundShares(amount/c.currentPrice));
 game.holdings[ticker]=roundShares(game.holdings[ticker]-shares);game.cash=clampMoney(game.cash+shares*c.currentPrice);
 logEvent(`Sold ${shares.toFixed(4)} shares of ${ticker} for ${money(shares*c.currentPrice)}.`);clearNotice();updateUI();
}
function liquidateForExpense(amount){
 // Emergency expenses sell stock shares first, then funds, then locked real estate as a last resort.
 let need=Math.max(0,amount-game.cash);
 for(const [ticker,shares] of Object.entries(game.holdings)){
   if(need<=.001)break;const c=companyData[ticker];if(!shares||!c.currentPrice)continue;
   const saleShares=Math.min(shares,need/c.currentPrice+1e-7);
   const proceeds=saleShares*c.currentPrice;
   game.holdings[ticker]=roundShares(shares-saleShares);game.cash+=proceeds;need=Math.max(0,amount-game.cash);
   logEvent(`Emergency liquidation: sold ${ticker} for ${money(proceeds)}.`);
 }
 for(const key of ["indexFund","gold","savings","crypto","jewelry","realEstate"]){
   if(need<=.001)break;const taken=Math.min(game.portfolio[key],need);
   if(taken<=0)continue;game.portfolio[key]-=taken;game.cash+=taken;need=Math.max(0,amount-game.cash);
   if(key==="realEstate"){
     let rem=taken;for(const lot of game.realEstateLots){const n=Math.min(rem,lot.value);lot.value-=n;rem-=n;if(rem<=.001)break;}
     game.realEstateLots=game.realEstateLots.filter(l=>l.value>.001);
   }
   logEvent(`Emergency liquidation: sold ${money(taken)} of ${investments[key].name}${key==="realEstate"?" (lock waived)":""}.`);
 }
 if(game.cash+.001<amount){game.cash=0;finishGame(`GAME OVER — Could not pay an emergency expense of ${money(amount)}.`);return false;}
 game.cash=clampMoney(game.cash-amount);return true;
}
function decideMood(){
 const r=Math.random();game.marketMood=r<.10?"panic":r<.30?"bearish":r<.70?"neutral":r<.90?"bullish":"euphoria";
 return {panic:-.15,bearish:-.05,neutral:0,bullish:.05,euphoria:.12}[game.marketMood];
}
const randomSwing=v=>(Math.random()*2-1)*v;
function advanceCalendar(){game.month++;if(game.month>12){game.month=1;game.year++;}}
function applyMarketMonth(){
 const trend=decideMood(),indexChange=trend+randomSwing(.035);
 for(const [key,inv] of Object.entries(investments)){
   const value=game.portfolio[key];if(!value)continue;
   let rate=inv.baseReturn+randomSwing(inv.volatility);
   if(key==="indexFund")rate+=indexChange;
   if(key==="gold")rate-=indexChange*.65;
   if(key==="jewelry")rate-=indexChange*.2;
   if(key==="crypto"&&Math.random()<inv.crashChance){rate=-.5;logEvent("Crypto crash: -50% this month!");}
   game.portfolio[key]=clampMoney(value*Math.max(0,1+rate));
 }
 // Keep individual real-estate purchase locks proportional as property values move.
 const lotTotal=game.realEstateLots.reduce((a,l)=>a+l.value,0);
 if(lotTotal>0){const scale=game.portfolio.realEstate/lotTotal;for(const lot of game.realEstateLots)lot.value*=scale;}
 for(const c of Object.values(companyData)){
   if(game.year<c.availableYear){c.prices[simKey()]=null;continue;}
   if(c.deathYear&&game.year>=c.deathYear){c.currentPrice=0;c.prices[simKey()]=0;continue;}
   // Stocks first listed after 2000 enter at a fictional $100.
   if(c.currentPrice<=0)c.currentPrice=100;
   const priceTrend=c.ticker==="SP500"?indexChange:trend+randomSwing(c.volatility);
   c.currentPrice=Math.max(.01,Math.round(c.currentPrice*Math.max(.05,1+priceTrend)*100)/100);
 }
 // Market events have real effects on the corresponding stock prices.
 const r=Math.random();let event=null;
 if(r<.05)event={ticker:"SP500",multiplier:.8,text:"Global selloff — the market index dropped 20%."};
 else if(r<.10)event={ticker:"AAPL",multiplier:1.25,text:"Apple product excitement — AAPL jumped 25%."};
 else if(r<.15)event={ticker:"JPM",multiplier:.8,text:"Banking scare — JPM fell 20%."};
 if(event){const c=companyData[event.ticker];if(isAvailable(c)){
   c.currentPrice=Math.max(.01,Math.round(c.currentPrice*event.multiplier*100)/100);
   c.events[simKey()]=event.text;logEvent(`Market news: ${event.text}`);
   if(event.ticker==="SP500")game.portfolio.indexFund=clampMoney(game.portfolio.indexFund*.8);
 }}
 for(const c of Object.values(companyData))c.prices[simKey()]=c.currentPrice;
 logEvent(`Market moved (${game.marketMood}). Stock and investment values updated.`);
}
function showChoice(title,text,choices){
 game.pendingChoice=true;$("choiceTitle").textContent=title;$("choiceText").textContent=text;
 const buttons=$("choiceButtons");buttons.replaceChildren();
 for(const choice of choices){const btn=document.createElement("button");btn.className=`btn ${choice.style||"primary"}`;btn.textContent=choice.label;
 btn.addEventListener("click",()=>{if(!game.pendingChoice)return;game.pendingChoice=false;$("choicePanel").classList.add("hidden");choice.action();checkBankruptcy();updateUI();});buttons.append(btn);}
 $("choicePanel").classList.remove("hidden");updateUI();
}
function personalEvent(){
 const r=Math.random();
 if(r<.05){
   const cost=clampMoney(2000*Math.pow(1.03,game.year-2000));game.carBroken=true;
   logEvent(`Car crash! Repairs cost ${money(cost)} (3% annual inflation since 2000).`);
   showChoice("Car crash!",`Your car is unusable until repaired. Pay ${money(cost)}. If necessary, investments will be sold automatically.`,[
     {label:`Repair car · ${money(cost)}`,action:()=>{if(liquidateForExpense(cost)){game.carBroken=false;logEvent("Your car has been repaired.");}}}
   ]);
 }else if(r<.15){game.cash+=1000;logEvent("A generous friend gave you $1,000!");}
 else if(r<.35){logEvent("You slipped on a banana peel. Medical costs: $500.");liquidateForExpense(500);}
 else if(r<.55){game.cash+=200;logEvent("A friend gave you $200!");}
 else if(r<.60){
   logEvent("You were offered a $100 scratch-off ticket.");
   showChoice("Scratch-off lottery", "Pay $100 for a 50% chance to win $2,000, or decline. Investments can be sold to cover the ticket.",[
     {label:"Buy ticket · $100",action:()=>{if(!liquidateForExpense(100))return;if(Math.random()<.5){logEvent("Scratch-off: no prize.");}else{game.cash+=2000;logEvent("Scratch-off WIN! You received $2,000.");}}},
     {label:"No thanks",style:"secondary",action:()=>logEvent("You declined the scratch-off ticket.")}
   ]);
 }else if(r<.90){const q=investingQuotes[Math.floor(Math.random()*investingQuotes.length)];logEvent(`Found investing advice: “${q.quote}” — ${q.by}`);}
 else if(r<.99){logEvent("You broke your computer. Repair/replacement costs $1,500.");liquidateForExpense(1500);}
 else if(r<.999){game.cash+=100000;logEvent("LOTTERY WIN! You received $100,000!");}
 else{game.cash+=100000000;logEvent("JACKPOT!!! You won $100,000,000!");}
}
function nextTurn(){
 if(game.ended||game.pendingChoice)return;
 clearNotice();game.completedMonths++;
 advanceCalendar();applyMarketMonth();personalEvent();
 if(!game.ended&&game.completedMonths>=TOTAL_MONTHS){
   if(game.pendingChoice){ // End after player resolves the last month's event.
     // The pending choice callback completes the game after resolution.
   }else finishGame(`SIMULATION COMPLETE — Your final net worth is ${money(netWorth())}.`);
 }
 if(!game.ended)checkBankruptcy();updateUI();
}
function renderInvestments(){
 const list=$("investmentList");list.replaceChildren();
 for(const [key,inv] of Object.entries(investments)){
 const card=document.createElement("article");card.className="investment-card";card.dataset.key=key;
 card.innerHTML=`<h3>${inv.name}</h3><p class="risk ${inv.risk.toLowerCase().replaceAll(" ","-")}">Risk: ${inv.risk}</p><p>Base return: ${(inv.baseReturn*100).toFixed(0)}% / month</p><p>Volatility: ±${(inv.volatility*100).toFixed(0)}%</p><p>${inv.special}</p><div class="allocation">Allocated: <strong id="alloc-${key}">$0.00</strong></div><div class="controls"><input class="trade-control" type="number" min="0.01" step="0.01" placeholder="Amount in dollars" aria-label="${inv.name} amount"><button class="btn invest trade-control">Invest</button><button class="btn sell trade-control">Sell</button></div>`;
 const input=card.querySelector("input");card.querySelector(".invest").addEventListener("click",()=>invest(key,validAmount(input.value)));
 card.querySelector(".sell").addEventListener("click",()=>sell(key,validAmount(input.value)));
 list.appendChild(card);
 }
}
function renderStocksList(){
 const query=$("stockSearch").value.trim().toLowerCase(),sector=$("stockFilter").value;
 const list=$("stocksList");list.replaceChildren();
 for(const c of Object.values(companyData)){
  if(sector!=="all"&&c.sector!==sector)continue;
  if(!`${c.name} ${c.ticker}`.toLowerCase().includes(query))continue;
  const available=isAvailable(c),value=game.holdings[c.ticker]*c.currentPrice;
  const card=document.createElement("article");card.className="stock-item";
  const status=c.deathYear&&game.year>=c.deathYear?"Bankrupt":game.year<c.availableYear?`Available ${c.availableYear}`:"Tradable";
  card.innerHTML=`<h3></h3><p></p><div class="stock-price"></div><small></small><div class="stock-trade"><input class="trade-control" type="number" min="0.01" step="0.01" placeholder="Amount in dollars" aria-label="Trade amount for ${c.ticker}"><button class="btn invest trade-control">Buy</button><button class="btn sell trade-control">Sell</button></div>`;
  card.querySelector("h3").textContent=`${c.ticker} — ${c.name}`;
  card.querySelector("p").textContent=`${c.sector} · Monthly volatility ±${Math.round(c.volatility*100)}% · ${status}`;
  card.querySelector(".stock-price").textContent=available?money(c.currentPrice):"Not tradable";
  card.querySelector("small").textContent=`Owned: ${game.holdings[c.ticker].toFixed(4)} shares (${money(value)})`;
  const input=card.querySelector("input"),buy=card.querySelector(".invest"),sell=card.querySelector(".sell");
  buy.disabled=!available||game.ended||game.pendingChoice;
  sell.disabled=!available||value<=0||game.ended||game.pendingChoice;
  input.disabled=game.ended||game.pendingChoice;
  buy.addEventListener("click",()=>buyStock(c.ticker,validAmount(input.value)));
  sell.addEventListener("click",()=>sellStock(c.ticker,validAmount(input.value)));
  list.appendChild(card);
 }
 if(!list.childElementCount){const p=document.createElement("p");p.textContent="No stocks match your search.";list.append(p);}
}
function restart(){resetState();$("eventLog").replaceChildren();logEvent("Welcome! You have $10,000. Advance one month at a time.");
 $("stocksPanel").classList.add("hidden");$("choicePanel").classList.add("hidden");clearNotice();updateUI();}
function initialize(){
 renderInvestments();const sectorSelect=$("stockFilter");
 for(const sector of [...new Set(Object.values(companyData).map(c=>c.sector))].sort()){
  const option=document.createElement("option");option.value=sector;option.textContent=sector;sectorSelect.append(option);
 }
 $("nextTurnBtn").addEventListener("click",nextTurn);
 $("openStocksBtn").addEventListener("click",()=>{$("stocksPanel").classList.remove("hidden");renderStocksList();});
 $("closeStocksBtn").addEventListener("click",()=>$("stocksPanel").classList.add("hidden"));
 $("stockSearch").addEventListener("input",renderStocksList);
 $("stockFilter").addEventListener("change",renderStocksList);
 $("restartBtn").addEventListener("click",()=>{if(confirm("Restart the game and erase all progress?"))restart();});
 restart();
}
// When the last month's optional/required choice resolves, complete the simulation.
const originalShowChoice=showChoice;
showChoice=function(title,message,choices){
 originalShowChoice(title,message,choices.map(c=>({...c,action:()=>{
   c.action();
   if(!game.ended&&game.completedMonths>=TOTAL_MONTHS)finishGame(`SIMULATION COMPLETE — Your final net worth is ${money(netWorth())}.`);
 }})));
};
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",initialize);else initialize();
//THIS IS GRAPH STUFF DONT TOUCH

const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

let currentMonth = 0;
let currentSymbol = "AAPL";

const stockData = {};
const labels = [];

let chart;

function generateStockHistory(v, s) {
    const p = [s];

    for (let i = 1; i < TOTAL_MONTHS; i++) {
        let m = Math.random() * v * 2 - v + 0.015;
        let n = p[i - 1] * (1 + m);

        if (n < 1) n = 1;

        p.push(+n.toFixed(2));
    }

    return p;
}

function buildStocks() {
    companies.forEach(([symbol, name, sector, volatility, availableYear]) => {
        stockData[symbol] = {
            symbol,
            name,
            sector,
            volatility,
            availableYear,
            prices: generateStockHistory(
                volatility,
                50 + Math.random() * 100
            )
        };
    });
}

function buildLabels() {
    labels.length = 0;

    let y = START_YEAR;

    for (let i = 0; i < TOTAL_MONTHS; i++) {
        labels.push(`${months[i % 12]} ${y}`);

        if (i % 12 === 11) {
            y++;
        }
    }
}

function createChart() {
    chart = new Chart(document.getElementById("stockChart"), {
        type: "line",
        data: {
            labels: ["Jan 2000"],
            datasets: [{
                label: "Apple",
                data: [],
                borderColor: "#083c89",
                backgroundColor: "rgba(13,110,253,.15)",
                fill: true,
                tension: 0.3,
                pointRadius: 2,
                borderWidth: 3
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: {
                mode: "index",
                intersect: false
            },
            plugins: {
                legend: {
                    display: true
                }
            }
        }
    });
}
function showStock(symbol) {
    if (!chart) return;
    currentSymbol = symbol;
    const stock = stockData[symbol];
    const title = document.getElementById("selectedStock");
    if (title) {
        title.innerText = `${stock.name} (${stock.symbol})`;
    }
    chart.data.labels = labels.slice(0, currentMonth + 1);
    chart.data.datasets[0].label = stock.name;
    chart.data.datasets[0].data = stock.prices.slice(0, currentMonth + 1);
    chart.update();
}
function renderStockButtons() {
    const stockList = document.getElementById("stockList");
    if (!stockList) return;
    stockList.innerHTML = "";
    const currentYear = START_YEAR + Math.floor(currentMonth / 12);
    companies.forEach(([symbol, name, , , availableYear]) => {
        if (currentYear < availableYear) return;
        const btn = document.createElement("button");
        btn.className = "btn btn-outline-primary mb-1 w-100";
        btn.innerHTML = `
            <strong>${symbol}</strong><br>
            <small>${name}</small>
        `;
        btn.addEventListener("click", () => {
            showStock(symbol);
        });
        stockList.appendChild(btn);
    });
}
function nextMonth() {
    if (currentMonth >= TOTAL_MONTHS - 1) return;
    currentMonth++;
    const year = START_YEAR + Math.floor(currentMonth / 12);
    const month = currentMonth % 12;
    const dateLabel = document.getElementById("currentDate");
    if (dateLabel) {dateLabel.innerText = `${months[month]} ${year}`;}
    renderStockButtons();
    showStock(currentSymbol);
}