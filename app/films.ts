export type Film = {
  id: string;
  title: string;
  /** Star · director. */
  by: string;
  /** What the video is: Trailer, Teaser, Glimpse… */
  kind: string;
  /** Release date as announced. */
  date: string;
  /** YouTube video id of the official upload. */
  yt: string;
  /** Telugu film (shown in the Tollywood line-up). */
  telugu?: boolean;
};

// Every id below was checked against YouTube's oEmbed endpoint (official channel, embeddable)
// on 27 Dec 2026. Release dates are as announced at that time and do move.
export const FILMS: Film[] = [
  { id: "varanasi", title: "Varanasi", by: "Mahesh Babu · S. S. Rajamouli", kind: "Trailer", date: "7 Apr 2027", yt: "GFCvD76qwPA", telugu: true },
  { id: "fauzi", title: "Fauzi", by: "Prabhas · Hanu Raghavapudi", kind: "Teaser", date: "19 Mar 2027", yt: "Ra09pAJN9LI", telugu: true },
  { id: "dragon", title: "Dragon", by: "NTR · Prashanth Neel", kind: "Glimpse", date: "11 Jun 2027", yt: "bedocP4nRAo", telugu: true },
  { id: "spirit", title: "Spirit", by: "Prabhas · Sandeep Reddy Vanga", kind: "Audio teaser", date: "2027", yt: "VCGVPiD4BP0", telugu: true },
  { id: "raaka", title: "Raaka", by: "Allu Arjun · Atlee", kind: "Title theme", date: "To be announced", yt: "3UKmHZOGon4", telugu: true },
  { id: "kaaka", title: "Kaaka", by: "Chiranjeevi · Bobby Kolli", kind: "Title glimpse", date: "13 Jan 2027", yt: "qJQU9mZugZM", telugu: true },
  { id: "mysaa", title: "Mysaa", by: "Rashmika · Rawindra Pulle", kind: "Trailer", date: "1 Jan 2027", yt: "NacYvYkzUs0", telugu: true },
  { id: "dada", title: "Dada", by: "Balakrishna · Gopichandh Malineni", kind: "Trailer", date: "In cinemas", yt: "xxscwO4JyFQ", telugu: true },
  { id: "january-12", title: "January 12 Vidudala", by: "Venkatesh, Kalyan Ram · Anil Ravipudi", kind: "Title reveal", date: "12 Jan 2027", yt: "5Tu9NDcid8Q", telugu: true },
  { id: "g2", title: "G2", by: "Adivi Sesh · Vinay Sirigineedi", kind: "Teaser", date: "2027", yt: "zE9yQVobnp4", telugu: true },
  { id: "mahakali", title: "Mahakali", by: "Sriya Reddy · Prasanth Varma", kind: "Glimpse", date: "Summer 2027", yt: "VRffLvdssCg", telugu: true },
  { id: "king100", title: "King100", by: "Nagarjuna · Ra Karthik", kind: "Glimpse", date: "2027", yt: "OgF4eRYcHd8", telugu: true },
  { id: "george-krish", title: "George Krish", by: "Sharwanand · Sreenu Vaitla", kind: "Teaser", date: "14 Jan 2027", yt: "HCosqvY9-pk", telugu: true },
  { id: "family-pack", title: "Family Pack", by: "Sree Vishnu · Ram Abbaraju", kind: "Teaser", date: "14 Jan 2027", yt: "H6THWs8RP2Q", telugu: true },
  { id: "syg", title: "Sambarala Yeti Gattu", by: "Sai Durgha Tej · Rohith KP", kind: "Glimpse", date: "Sankranti 2027", yt: "WrwcrBfZWmY", telugu: true },
  { id: "rowdy-janardhana", title: "Rowdy Janardhana", by: "Vijay Deverakonda · Ravi Kiran Kola", kind: "Title glimpse", date: "To be announced", yt: "Q1s_CWfGAHk", telugu: true },
  { id: "odyssey", title: "The Odyssey", by: "Matt Damon · Christopher Nolan", kind: "Trailer", date: "Released", yt: "f_bKjZeJBBI" },
  { id: "dune3", title: "Dune: Part Three", by: "Timothée Chalamet · Denis Villeneuve", kind: "Trailer", date: "Released", yt: "NdvqHc56lE0" },
  { id: "doomsday", title: "Avengers: Doomsday", by: "Marvel Studios · Russo Brothers", kind: "Trailer", date: "Released", yt: "Wb8Tq_HD4E8" },
  { id: "ramayana", title: "Ramayana", by: "Ranbir Kapoor · Nitesh Tiwari", kind: "Trailer", date: "Released", yt: "1zip1rNaNYs" },
  { id: "spiderman", title: "Spider-Man: Brand New Day", by: "Tom Holland · Destin Daniel Cretton", kind: "Trailer", date: "Released", yt: "BwntXFBNfOA" },
  { id: "peddi", title: "Peddi", by: "Ram Charan · Buchi Babu Sana", kind: "Trailer", date: "Released", yt: "P5gLBHhRkpw" },
];

export const findFilm = (id: string | null) => FILMS.find((f) => f.id === id);
export const thumb = (yt: string, size: "mq" | "hq" | "maxres" = "mq") =>
  `https://i.ytimg.com/vi/${yt}/${size}default.jpg`;
