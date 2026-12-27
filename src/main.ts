import "./style.css";
import { catalogue } from "./catalogue.ts";
import { formatPrix, trierProduits, estTri, panierVersTexte, texteVersPanier } from "./outils.ts";
import { ajouterAuPanier, retirerDuPanier, nombreArticles, quantiteDans, texteStock, changerQuantite, codeValide, resumeCommande } from "./panier.ts";
import type { LignePanier, Produit, Tri } from "./types.ts";

function trouver<T extends HTMLElement>(selecteur: string): T {
  const element = document.querySelector<T>(selecteur);
  if (!element) {
    throw new Error(`Élément ${selecteur} introuvable : vérifiez index.html`);
  }
  return element;
}

const zoneCatalogue = trouver<HTMLDivElement>("#catalogue");
const listePanier = trouver<HTMLUListElement>("#lignes-panier");
const zoneTotal = trouver<HTMLElement>("#total");
const compteur = trouver<HTMLSpanElement>("#compteur");
const champRecherche = trouver<HTMLInputElement>("#recherche");
const filtreCategorie = trouver<HTMLSelectElement>("#filtre-categorie");
const panierVide = trouver<HTMLParagraphElement>("#panier-vide");
const boutonVider = trouver<HTMLButtonElement>("#vider");
const choixTri = trouver<HTMLSelectElement>("#tri");
const formulairePromo = trouver<HTMLFormElement>("#promo");
const champCode = trouver<HTMLInputElement>("#code");
const messagePromo = trouver<HTMLParagraphElement>("#message-promo");
const zoneSousTotal = trouver<HTMLSpanElement>("#sous-total");
const zoneRemise = trouver<HTMLSpanElement>("#remise");
const zoneLivraison = trouver<HTMLSpanElement>("#livraison");

let panier: LignePanier[] = texteVersPanier(localStorage.getItem("boutique-panier"), catalogue);
let tri: Tri = "aucun";
let codeApplique = "";

function creerBouton(texte: string, action: () => void): HTMLButtonElement {
  const bouton = document.createElement("button");
  bouton.type = "button";
  bouton.textContent = texte;
  bouton.addEventListener("click", action);
  return bouton;
}

function creerCarte(produit: Produit): HTMLElement {
  const carte = document.createElement("article");
  carte.className = "carte";

  const titre = document.createElement("h3");
  titre.textContent = produit.nom;

  const prix = document.createElement("p");
  prix.className = "prix";
  prix.textContent = formatPrix(produit.prix);

  const reste = produit.stock - quantiteDans(panier, produit.id);
  const stock = document.createElement("p");
  stock.textContent = texteStock(produit.stock, reste);

  const texte = produit.stock === 0 ? "Épuisé" : reste === 0 ? "Stock atteint" : "Ajouter au panier";
  const bouton = creerBouton(texte, () => {
    panier = ajouterAuPanier(panier, produit);
    afficherPanier();
  });
  bouton.disabled = reste === 0;

  carte.append(titre, prix, stock, bouton);
  return carte;
}

function produitsAffiches(): Produit[] {
  const texte = champRecherche.value.trim().toLowerCase();
  const categorie = filtreCategorie.value;
  return catalogue.filter(
    (produit) =>
      (categorie === "toutes" || produit.categorie === categorie) &&
      produit.nom.toLowerCase().includes(texte)
  );
}

function afficherCatalogue(): void {
  const produits = trierProduits(produitsAffiches(), tri);
  if (produits.length === 0) {
    const message = document.createElement("p");
    message.textContent = "Aucun produit ne correspond à votre recherche.";
    zoneCatalogue.replaceChildren(message);
    return;
  }
  zoneCatalogue.replaceChildren(...produits.map(creerCarte));
}

function creerLignePanier(ligne: LignePanier): HTMLLIElement {
  const id = ligne.produit.id;
  const moins = creerBouton("-", () => {
    panier = changerQuantite(panier, id, -1);
    afficherPanier();
  });
  const plus = creerBouton("+", () => {
    panier = changerQuantite(panier, id, 1);
    afficherPanier();
  });
  plus.disabled = ligne.quantite >= ligne.produit.stock;
  const retirer = creerBouton("Retirer", () => {
    panier = retirerDuPanier(panier, id);
    afficherPanier();
  });

  const element = document.createElement("li");
  element.append(moins, ` ${ligne.quantite} `, plus, ` ${ligne.produit.nom} : ${formatPrix(ligne.produit.prix * ligne.quantite)} `, retirer);
  return element;
}

function afficherPanier(): void {
        localStorage.setItem("boutique-panier", panierVersTexte(panier));
  listePanier.replaceChildren(...panier.map(creerLignePanier));
  const resume = resumeCommande(panier, codeApplique);
  zoneSousTotal.textContent = formatPrix(resume.sousTotal);
  zoneRemise.textContent = formatPrix(resume.remise);
  zoneLivraison.textContent = resume.livraison === 0 ? "Offerte" : formatPrix(resume.livraison);
  zoneTotal.textContent = formatPrix(resume.total);
  compteur.textContent = String(nombreArticles(panier));
  panierVide.hidden = panier.length > 0;
  boutonVider.disabled = panier.length === 0;
  afficherCatalogue();

}

champRecherche.addEventListener("input", afficherCatalogue);
filtreCategorie.addEventListener("change", afficherCatalogue);
choixTri.addEventListener("change", () => {
  if (estTri(choixTri.value)) {
    tri = choixTri.value;
    afficherCatalogue();
  }
});
formulairePromo.addEventListener("submit", (evenement) => {
  evenement.preventDefault();
  codeApplique = champCode.value;
  messagePromo.textContent = codeValide(codeApplique)
    ? "Code TERANGA10 appliqué : 10 % de remise."
    : "Code inconnu.";
  afficherPanier();
});
boutonVider.addEventListener("click", () => {
  if (confirm("Vider le panier ?")) {
    panier = [];
    afficherPanier();
  }
});

afficherPanier();