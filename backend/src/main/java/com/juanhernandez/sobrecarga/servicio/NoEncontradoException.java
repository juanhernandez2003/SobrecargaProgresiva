package com.juanhernandez.sobrecarga.servicio;

/** Se traduce a HTTP 404. */
public class NoEncontradoException extends RuntimeException {

    public NoEncontradoException(String mensaje) {
        super(mensaje);
    }
}
