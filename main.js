import { ethers, BrowserProvider, Contract, formatEther, parseEther } from "ethers";
import { contractABI, contractAddress } from "./abi.js";


let provider;
let signer;
let charityDAO;

// collegamento degli ID dell' HTML
const connectButton = document.getElementById("connectButton");
const statusText = document.getElementById("status");
const totalDonationsText = document.getElementById("totalDonations");

// connessione a MetaMask
connectButton.onclick = async () => {
    if (window.ethereum) {
        try {
            await window.ethereum.request({ method: "eth_requestAccounts" });
            
            // inizializzazione del BrowserProvider
            provider = new BrowserProvider(window.ethereum);
            signer = await provider.getSigner();
            
            const address = await signer.getAddress();
            statusText.innerText = `Connesso: ${address}`;

            // inizializzazione del Contract
            charityDAO = new Contract(contractAddress, contractABI, signer);

            updateTotal(); 
            alert("MetaMask connesso con successo!");
        } catch (error) {
            console.error(error);
            alert("Connessione rifiutata o errore.");
        }
    } else {
        alert("Per favore, installa l'estensione MetaMask!");
    }
};

// funzione che permette di leggere il contenuto della cassa, direttamente sulla pagina html
async function updateTotal() {
    if (charityDAO) {
        // totale delle donazioni avvenute nel corso del tempo
        const total = await charityDAO.totalDonations();
        totalDonationsText.innerText = `Storico Donazioni: ${formatEther(total)} ETH`;

        // quantità di eth disponibili effettivamente in cassa
        const saldoReale = await provider.getBalance(contractAddress);

        // stampa in concole e in pagina il costo disponibile
        totalDonationsText.innerText += ` | Disponibili in Cassa: ${formatEther(saldoReale)} ETH`;
    }
}

//donazione
document.getElementById("donateButton").onclick = async () => {
    const amount = document.getElementById("donationAmount").value;
    if (!amount || amount <= 0) return alert("Inserisci un importo valido!");

    try {
        // conversione del numero dell'importo in wei
        const amountInWei = ethers.parseEther(amount);
        
        const tx = await charityDAO.donate({ value: amountInWei });
        statusText.innerText = "Transazione in corso... attendi.";
        await tx.wait(); 
        
        alert("Donazione completata! Hai ricevuto il tuo badge NFT.");
        updateTotal();
        statusText.innerText = "Transazione confermata!";
    } catch (error) {
        console.error(error);
        alert("Errore nella donazione. Controlla la console.");
    }
};

// creazione della proposta
document.getElementById("createProposalButton").onclick = async () => {
    const address = document.getElementById("charityAddress").value;
    const amount = document.getElementById("proposalAmount").value;
    const desc = document.getElementById("proposalDesc").value;

    try {
        
        const importoInWei = ethers.parseEther(amount); 
        const tx = await charityDAO.createProposal(address, importoInWei, desc);
        await tx.wait(); 
        
        alert("Proposta creata con successo!");
    } catch (error) {
        console.error("Errore nella creazione della proposta:", error);
        alert("Errore. Controlla la console.");
    }
    
};

// votazione della proposta
document.getElementById("voteButton").onclick = async () => {
    const id = document.getElementById("proposalId").value;
    if (!id) return alert("Inserisci l'ID della proposta!");

    try {
        const tx = await charityDAO.vote(id);
        statusText.innerText = "Voto in corso...";
        await tx.wait();
        
        alert("Voto registrato con successo!");
        statusText.innerText = "Transazione confermata!";
    } catch (error) {
        console.error(error);
        alert("Errore: hai già votato o la proposta non esiste");
    }
};

// esecuzione della proposta
document.getElementById("executeButton").onclick = async () => {
    const id = document.getElementById("proposalId").value;
    if (!id) return alert("Inserisci l'ID della proposta!");

    try {
        const tx = await charityDAO.executeProposal(id);
        statusText.innerText = "Esecuzione in corso...";
        await tx.wait();
        
        alert("I fondi sono stati inviati all'ente benefico.");
        updateTotal();
        statusText.innerText = "Transazione confermata!";
    } catch (error) {
        console.error(error);
        alert("Errore: numero dei voti della commissione non raggiunto (minimo 2 voti) oppure proposta già eseguita.");
    }
};
