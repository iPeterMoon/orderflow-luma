variable "region" {
  description = "Región de AWS donde se crea la Lambda"
  type        = string
  default     = "us-east-2"
}

variable "prefijo" {
  description = "Inicio del nombre de los recursos"
  type        = string
  default     = "orderflow-notifications"
}

variable "jar" {
  description = "Ruta al .jar de notifications-lambda (relativa a infra/)"
  type        = string
  default     = "../notifications-lambda/target/notifications-lambda-0.1.0-SNAPSHOT.jar"
}

variable "memoria" {
  description = "Memoria de la función en MB"
  type        = number
  default     = 1024

  validation {
    condition     = var.memoria >= 128 && var.memoria <= 1024
    error_message = "Para la clase: entre 128 y 1024 MB."
  }
}

variable "timeout" {
  description = "Segundos máximos por invocación"
  type        = number
  default     = 10
}


variable "alarma_email" {
  description = "Correo que recibe la alarma de errores"
  type        = string
  default     = ""
  sensitive   = true
}

variable "alarma_umbral_errores" {
  description = "Errores por minuto a partir de los cuales se dispara la alarma"
  type        = number
  default     = 1
}
