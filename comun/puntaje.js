// Puntajes por nota y por pose. Todo de 0 a 1; el juego lo lleva a 10.000.
import { distancia } from './voz.js';

const ATRASOS = [.04, .11, .18, .26];          // parlante + aire + micrófono: se queda con el que mejor le va a cada nota
const HACE_FALTA = .45;                        // parte de la nota que hay que clavar (el resto es respirar y consonantes)

/** De 0 a 1 según cuán lejos está de la nota: perfecto hasta un semitono, cero desde dos y medio. */
export function cerca(midi, objetivo) {
  if (midi === null) return 0;
  return Math.max(0, Math.min(1, (2.5 - Math.abs(distancia(midi, objetivo))) / 1.5));
}

export class PuntajeCanto {
  /** notas: [{ inicio, fin, midi, … }] en segundos, ordenadas. Las que traen «libre» (habladas) no cuentan para el promedio. */
  constructor(notas) {
    this.notas = notas;
    this.suma = notas.map(() => new Float32Array(ATRASOS.length));
    this.desde = 0;
    this.cerradas = 0;
    this.total = 0;
    this.peso = 0;
  }

  /** Suma un cuadro. Devuelve las notas que se acaban de cerrar: [{ i, puntos }]. */
  cuadro(t, dt, midi) {
    const salida = [];
    while (this.desde < this.notas.length && t - ATRASOS.at(-1) > this.notas[this.desde].fin) {
      const n = this.notas[this.desde], dura = n.fin - n.inicio;
      const puntos = Math.min(1, Math.max(...this.suma[this.desde]) / (dura * HACE_FALTA));
      const peso = n.libre ? 0 : Math.sqrt(dura);
      this.total += puntos * peso;
      this.peso += peso;
      salida.push({ i: this.desde++, puntos });
    }
    for (let i = this.desde; i < this.notas.length && this.notas[i].inicio < t; i++) {
      ATRASOS.forEach((a, k) => {
        const x = t - a;
        if (x >= this.notas[i].inicio && x < this.notas[i].fin) this.suma[i][k] += dt * cerca(midi, this.notas[i].midi);
      });
    }
    return salida;
  }

  get promedio() { return this.peso ? this.total / this.peso : 0; }
}

export class PuntajeBaile {
  /** pasos: [{ t, pose }]: hay que estar en la pose en el segundo t. */
  constructor(pasos) {
    this.pasos = pasos;
    this.mejor = pasos.map(() => 0);
    this.sinVer = pasos.map(() => false);
    this.desde = 0;
    this.contados = 0;
    this.total = 0;
  }

  /** parecido(pose) de 0 a 1, o null si no se puede medir (ese paso no cuenta). Devuelve los pasos que se acaban de cerrar. */
  cuadro(t, parecido) {
    const salida = [];
    while (this.desde < this.pasos.length && t > this.pasos[this.desde].t + .55) {
      if (this.sinVer[this.desde] && !this.mejor[this.desde]) { this.desde++; continue; }
      // Cualquier postura ya se parece un 40 %: de ahí para abajo no suma.
      const puntos = Math.max(0, Math.min(1, (this.mejor[this.desde] - .4) / .48));
      this.total += puntos;
      this.contados++;
      salida.push({ i: this.desde++, puntos });
    }
    if (parecido) {
      for (let i = this.desde; i < this.pasos.length && this.pasos[i].t - .35 < t; i++) {
        const x = parecido(this.pasos[i].pose);
        if (x === null) this.sinVer[i] = true; else this.mejor[i] = Math.max(this.mejor[i], x);
      }
    }
    return salida;
  }

  get promedio() { return this.contados ? this.total / this.contados : 0; }
}

export const estrellas = (puntos) => [1500, 3500, 5500, 7200, 8600].filter((x) => puntos >= x).length;
