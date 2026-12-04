package com.juanhernandez.sobrecarga.servicio;

/** Se traduce a HTTP 409: la petición es válida pero choca con el estado actual. */
public class ConflictoException extends RuntimeException {

    public ConflictoException(String mensaje) {
        super(mensaje);
    }
}
