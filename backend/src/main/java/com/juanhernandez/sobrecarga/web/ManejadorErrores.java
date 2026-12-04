package com.juanhernandez.sobrecarga.web;

import com.juanhernandez.sobrecarga.servicio.ConflictoException;
import com.juanhernandez.sobrecarga.servicio.NoEncontradoException;
import com.juanhernandez.sobrecarga.servicio.SolicitudInvalidaException;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

/** Todos los errores salen como {"error": "...", "mensaje": "..."}. */
@RestControllerAdvice
public class ManejadorErrores {

    public record ErrorDto(String error, String mensaje) {
    }

    @ExceptionHandler(NoEncontradoException.class)
    public ResponseEntity<ErrorDto> noEncontrado(NoEncontradoException e) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new ErrorDto("no_encontrado", e.getMessage()));
    }

    @ExceptionHandler(ConflictoException.class)
    public ResponseEntity<ErrorDto> conflicto(ConflictoException e) {
        return ResponseEntity.status(HttpStatus.CONFLICT).body(new ErrorDto("conflicto", e.getMessage()));
    }

    @ExceptionHandler(SolicitudInvalidaException.class)
    public ResponseEntity<ErrorDto> invalida(SolicitudInvalidaException e) {
        return ResponseEntity.badRequest().body(new ErrorDto("invalido", e.getMessage()));
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ErrorDto> validacion(MethodArgumentNotValidException e) {
        String detalle = e.getBindingResult().getFieldErrors().stream()
                .map(f -> f.getField() + ": " + f.getDefaultMessage())
                .collect(Collectors.joining("; "));
        return ResponseEntity.badRequest().body(new ErrorDto("invalido", detalle));
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ErrorDto> ilegible(HttpMessageNotReadableException e) {
        return ResponseEntity.badRequest().body(new ErrorDto("invalido", "JSON mal formado"));
    }
}
