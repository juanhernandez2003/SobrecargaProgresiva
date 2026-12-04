package com.juanhernandez.sobrecarga.servicio;

/** Se traduce a HTTP 400: una regla de negocio rechaza los datos. */
public class SolicitudInvalidaException extends RuntimeException {

    public SolicitudInvalidaException(String mensaje) {
        super(mensaje);
    }
}
