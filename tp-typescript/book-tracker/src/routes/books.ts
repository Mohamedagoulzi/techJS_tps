import { Router, Request, Response } from "express";
import BookModel from "../models/book.model";
import { Book } from "../Book";

const router = Router();

// GET tous les livres
router.get("/", async (req: Request, res: Response) => {
  const books = await BookModel.find();
  res.json(books);
});

// POST créer un livre
router.post("/", async (req: Request, res: Response) => {
  const { title, author, pages, status, price, pagesRead, format, suggestedBy } = req.body;

  // On utilise la classe Book pour créer l'objet
  const newBook = new Book(title, author, pages, status, price, pagesRead, format, suggestedBy);

  // On sauvegarde en DB
  const saved = await BookModel.create(newBook);
  res.status(201).json(saved);
});

// DELETE un livre
router.delete("/:id", async (req: Request, res: Response) => {
  await BookModel.findByIdAndDelete(req.params.id);
  res.sendStatus(200);
});

// PATCH mettre à jour les pages lues ou terminer un livre
router.patch("/:id/pages", async (req: Request, res: Response) => {
  const { addPages, finished } = req.body;
  const book = await BookModel.findById(req.params.id);
  
  if (!book) {
    res.status(404).json({ error: "Livre non trouvé" });
    return;
  }

  if (finished) {
    book.pagesRead = book.pages;
    book.finished = true;
    book.status = "Read";
  } else if (addPages) {
    book.pagesRead += addPages;
    if (book.pagesRead >= book.pages) {
      book.pagesRead = book.pages;
      book.finished = true;
      book.status = "Read";
    }
  }

  await book.save();
  res.json(book);
});

export default router;
