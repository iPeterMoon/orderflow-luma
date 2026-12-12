package mx.edu.orderflow.orders;

import java.time.Duration;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import software.amazon.awssdk.http.urlconnection.UrlConnectionHttpClient;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.lambda.LambdaClient;

/**
 * Elige cómo se notifican las órdenes nuevas.
 * <p>
 * Con {@code notifications.lambda.function-name} vacío (por ejemplo en las
 * pruebas o al correr en local sin AWS) no se notifica nada. Con un nombre de
 * función se invoca esa Lambda usando la cadena de credenciales por defecto de
 * AWS (variables de entorno AWS_ACCESS_KEY_ID y AWS_SECRET_ACCESS_KEY).
 */
@Configuration
public class NotificationsConfig {

    private static final Logger log = LoggerFactory.getLogger(NotificationsConfig.class);

    @Bean
    public OrderNotifier orderNotifier(
            @Value("${notifications.lambda.function-name:}") String functionName,
            @Value("${notifications.lambda.region:us-east-2}") String region) {
        if (functionName.isBlank()) {
            log.info("Notificaciones deshabilitadas: notifications.lambda.function-name está vacío");
            return order -> { };
        }
        log.info("Las órdenes nuevas se notifican a la Lambda {} en {}", functionName, region);
        LambdaClient client = LambdaClient.builder()
                .region(Region.of(region))
                .httpClientBuilder(UrlConnectionHttpClient.builder()
                        .connectionTimeout(Duration.ofSeconds(2))
                        .socketTimeout(Duration.ofSeconds(5)))
                .overrideConfiguration(c -> c.apiCallTimeout(Duration.ofSeconds(8)))
                .build();
        return new LambdaOrderNotifier(client, functionName);
    }
}
