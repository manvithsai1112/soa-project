output "public_ip" {
  description = "Public IP address of the PrecisionAuto Care server"
  value       = aws_instance.precisionauto_server.public_ip
}

output "application_url" {
  description = "Live PrecisionAuto Care Web Application URL"
  value       = "http://${aws_instance.precisionauto_server.public_ip}"
}

output "eureka_url" {
  description = "Eureka Service Registry URL"
  value       = "http://${aws_instance.precisionauto_server.public_ip}:8761"
}
