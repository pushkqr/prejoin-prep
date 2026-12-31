terraform {
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.0"
    }
  }

  backend "s3" {
    bucket       = "pushkqr-prejoin-tfstate"
    key          = "pipeline/terraform.tfstate"
    region       = "ap-south-1"
    profile      = "stonk-power"
    use_lockfile = true
  }
}

variable "aws_profile" {
  description = "AWS CLI profile used to create resources"
  type        = string
  default     = "stonk-power"
}

provider "aws" {
  region  = "ap-south-1"
  profile = var.aws_profile
}

data "aws_caller_identity" "current" {}

output "caller_arn" {
  value = data.aws_caller_identity.current.arn
}
