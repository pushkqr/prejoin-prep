terraform {
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.0"
    }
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

resource "aws_s3_bucket" "state" {
  bucket = "pushkqr-prejoin-tfstate"
}

resource "aws_s3_bucket_versioning" "versioning" {
  bucket = aws_s3_bucket.state.id

  versioning_configuration {
    status = "Enabled"
  }
}

output "state_bucket_name" {
  value = aws_s3_bucket.state.id
}
