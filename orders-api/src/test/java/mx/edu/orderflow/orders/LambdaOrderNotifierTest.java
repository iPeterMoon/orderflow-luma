package mx.edu.orderflow.orders;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import software.amazon.awssdk.core.exception.SdkClientException;
import software.amazon.awssdk.services.lambda.LambdaClient;
import software.amazon.awssdk.services.lambda.model.InvocationType;
import software.amazon.awssdk.services.lambda.model.InvokeRequest;
import software.amazon.awssdk.services.lambda.model.InvokeResponse;

class LambdaOrderNotifierTest {

    private final LambdaClient lambda = mock(LambdaClient.class);
    private final LambdaOrderNotifier notifier = new LambdaOrderNotifier(lambda, "orderflow-notifications-dev");
    private final Order order = new Order(1001, "c-1", new BigDecimal("250"), OrderStatus.CREATED);

    @Test
    void invokesLambdaAsynchronouslyWithOrderEvent() {
        // Arrange
        when(lambda.invoke(any(InvokeRequest.class))).thenReturn(InvokeResponse.builder().statusCode(202).build());
        var request = ArgumentCaptor.forClass(InvokeRequest.class);

        // Act
        notifier.orderCreated(order);

        // Assert
        verify(lambda).invoke(request.capture());
        assertEquals("orderflow-notifications-dev", request.getValue().functionName());
        assertEquals(InvocationType.EVENT, request.getValue().invocationType());
        assertEquals(LambdaOrderNotifier.payload(order), request.getValue().payload().asUtf8String());
    }

    @Test
    void payloadMatchesLambdaEvent() {
        // Act
        var payload = LambdaOrderNotifier.payload(order);

        // Assert: el mismo formato que espera Handler: {"orderId": "...", "customerId": "..."}
        assertTrue(payload.contains("\"orderId\":\"1001\""));
        assertTrue(payload.contains("\"customerId\":\"c-1\""));
    }

    @Test
    void awsFailureDoesNotBreakOrderCreation() {
        // Arrange
        when(lambda.invoke(any(InvokeRequest.class)))
                .thenThrow(SdkClientException.create("Unable to load credentials"));

        // Act & Assert
        assertDoesNotThrow(() -> notifier.orderCreated(order));
    }

    @Test
    void closesLambdaClient() {
        // Act
        notifier.close();

        // Assert
        verify(lambda).close();
    }
}
