package mx.edu.orderflow.orders;

import java.math.BigDecimal;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.web.servlet.MockMvc;

/**
 * Regresión: GET /api/orders/{id} respondía 500 para cualquier id porque el
 * código no se compilaba con -parameters y Spring no podía resolver el nombre
 * de la variable de ruta.
 */
@WebMvcTest(OrderController.class)
@Import({OrderService.class, NotificationsConfig.class})
class OrderControllerTest {

    @Autowired
    private MockMvc mvc;

    @Autowired
    private OrderService service;

    @Test
    void getByIdReturnsExistingOrder() throws Exception {
        // Arrange
        var order = service.create("student-1", new BigDecimal("150.00"));

        // Act & Assert
        mvc.perform(get("/api/orders/{id}", order.id()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(order.id()))
                .andExpect(jsonPath("$.customerId").value("student-1"))
                .andExpect(jsonPath("$.status").value("CREATED"));
    }

    @Test
    void getByIdReturnsNotFoundWithoutBodyForUnknownOrder() throws Exception {
        // Arrange
        long unknownId = 999_999L;

        // Act & Assert
        mvc.perform(get("/api/orders/{id}", unknownId))
                .andExpect(status().isNotFound())
                .andExpect(content().string(""));
    }
}
