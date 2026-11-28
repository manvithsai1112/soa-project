variable "aws_region" {
  description = "AWS region to deploy PrecisionAuto Care"
  type        = string
  default     = "ap-south-1"
}

variable "instance_type" {
  description = "EC2 instance type (t3.medium recommended for 6 Spring Boot services + Postgres)"
  type        = string
  default     = "t3.medium"
}

variable "key_name" {
  description = "Optional EC2 SSH key pair name"
  type        = string
  default     = ""
}

variable "repo_url" {
  description = "Git repository URL containing docker-compose.yml"
  type        = string
  default     = "https://github.com/manvithsai1112/soa-project.git"
}
