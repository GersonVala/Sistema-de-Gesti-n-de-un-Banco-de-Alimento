// el puente entre HTTP y el service de stock (solo lectura: el stock cambia con donaciones y entregas)
import type { Request, Response } from "express";
import * as stockService from "../services/stock.service.js";
import { leerPaginacion } from "../utils/paginacion.js";

// GET /api/stock?pagina=1&limite=10&categoria=LACTEOS&busqueda=leche
export async function listar(req: Request, res: Response): Promise<void> {
  const filtros = { categoria: req.query.categoria, busqueda: req.query.busqueda };
  res.status(200).json(await stockService.listar(filtros, leerPaginacion(req.query)));
}

// GET /api/stock/por-vencer?dias=7
export async function porVencer(req: Request, res: Response): Promise<void> {
  res.status(200).json(await stockService.porVencer(req.query.dias));
}
