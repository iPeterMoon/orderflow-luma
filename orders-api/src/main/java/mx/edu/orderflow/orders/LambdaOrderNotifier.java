package mx.edu.orderflow.orders;

import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;

import software.amazon.awssdk.core.SdkBytes;
import software.amazon.awssdk.services.lambda.LambdaClient;
import software.amazon.awssdk.services.lambda.model.InvocationType;
import software.amazon.awssdk.services.lambda.model.InvokeRequest;
import software.amazon.awssdk.services.lambda.model.InvokeResponse;

/**
 * Invoca notifications-lambda de forma asíncrona (InvocationType.EVENT) con el
 * evento {"orderId": "...", "customerId": "..."}.
 * <p>
 * Una falla al notificar nunca rompe la creación de la orden: solo se registra
 * en el log.
 */
public class LambdaOrderNotifier implements OrderNotifier, AutoCloseable {

    private static final Logger log = LoggerFactory.getLogger(LambdaOrderNotifier.class);
    private static final ObjectMapper JSON = new ObjectMapper();

    private final LambdaClient lambda;
    private final String functionName;

    public LambdaOrderNotifier(LambdaClient lambda, String functionName) {
        this.lambda = lambda;
        this.functionName = functionName;
    }

    @Override
    public void orderCreated(Order order) {
        try {
            InvokeResponse response = lambda.invoke(InvokeRequest.builder()
                    .functionName(functionName)
                    .invocationType(InvocationType.EVENT)
                    .payload(SdkBytes.fromUtf8String(payload(order)))
                    .build());
            log.info("Notificación de la orden {} enviada a {} (status {})",
                    order.id(), functionName, response.statusCode());
        } catch (RuntimeException e) {
            log.warn("No se pudo notificar la orden {} a {}: {}", order.id(), functionName, e.getMessage());
        }
    }

    static String payload(Order order) {
        try {
            return JSON.writeValueAsString(Map.of(
                    "orderId", String.valueOf(order.id()),
                    "customerId", order.customerId()));
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("No se pudo serializar la orden " + order.id(), e);
        }
    }

    @Override
    public void close() {
        lambda.close();
    }
}
