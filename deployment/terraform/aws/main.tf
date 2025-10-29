# terraform/aws/main.tf
provider "aws" {
  region = var.aws_region
}

# VPC and Networking
resource "aws_vpc" "procurement_vpc" {
  cidr_block           = "10.0.0.0/16"
  enable_dns_hostnames = true
  enable_dns_support   = true

  tags = {
    Name = "procurement-analytics-vpc"
  }
}

# Redshift Cluster
resource "aws_redshift_cluster" "procurement_warehouse" {
  cluster_identifier      = "procurement-analytics"
  database_name          = "procurement"
  master_username        = var.redshift_username
  master_password        = var.redshift_password
  node_type             = "dc2.large"
  cluster_type          = "multi-node"
  number_of_nodes       = 2
  
  vpc_security_group_ids = [aws_security_group.redshift_sg.id]
  db_subnet_group_name   = aws_redshift_subnet_group.procurement_subnet_group.name
  
  skip_final_snapshot = true
  
  tags = {
    Name = "procurement-analytics-warehouse"
  }
}

# EKS Cluster
resource "aws_eks_cluster" "procurement_cluster" {
  name     = "procurement-analytics"
  role_arn = aws_iam_role.eks_cluster_role.arn
  version  = "1.24"

  vpc_config {
    subnet_ids = aws_subnet.procurement_subnets[*].id
  }

  depends_on = [
    aws_iam_role_policy_attachment.eks_cluster_policy,
  ]
}
