---
title: Deploy on AWS EKS with RDS and S3 in Kestra
h1: AWS EKS Setup with RDS PostgreSQL and S3
sidebarTitle: Kubernetes on AWS EKS with Amazon RDS and S3
icon: /src/contents/docs/icons/aws-eks.svg
description: Deploy Kestra on Amazon EKS with RDS PostgreSQL and S3 for a scalable, cloud-native orchestration platform.
---

Deploy Kestra to AWS EKS with a PostgreSQL RDS database and an S3 internal storage backend.

## Prerequisites

- Basic command-line interface (CLI) skills.
- Familiarity with AWS EKS, RDS, S3, and Kubernetes.
- [Helm](https://helm.sh/docs/intro/install/) and the [AWS CLI](https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html) with AWS credentials configured.

## Launch an EKS Cluster

First, install [eksctl](https://eksctl.io/) and [kubectl](https://kubernetes.io/docs/tasks/tools/). After installing both, you can create the EKS cluster. There are plenty of configuration options available with `eksctl`, but the default settings are sufficient for this guide. Run the following command to create a cluster named `my-kestra-cluster`:

```shell
eksctl create cluster --name my-kestra-cluster --region us-east-1
```

Wait for the cluster to be created. Once it is confirmed that the cluster is up and that your kubecontext points to the cluster, run the following command:

```shell
kubectl get svc
```

## Launch AWS RDS for PostgreSQL
Navigate to the RDS console to create a PostgreSQL database. Once your database is created, configure the settings, ensuring the database is accessible from your EKS cluster. Make note of the database endpoint and port after creation for later use.

## Prepare an AWS S3 Bucket
Create a private S3 bucket (i.e., with public access blocked). Keep a record of the bucket name as this is needed for the [Kestra runtime and storage configuration](../../configuration/02.runtime-and-storage/index.md).


## Install Kestra on AWS EKS
Add the Kestra Helm chart repository:

```shell
helm repo add kestra https://helm.kestra.io/
helm repo update
```

Save the following [Helm values](https://github.com/kestra-io/kestra/blob/develop/charts/kestra/values.yaml) in `values.yaml` and replace the placeholders. The example assumes your RDS database is named `kestra` and listens on port `5432`.

```yaml
configurations:
  application:
    kestra:
      queue:
        type: postgres
      repository:
        type: postgres
      storage:
        type: s3
        s3:
          access-key: "<your-aws-access-key-id>"
          secret-key: "<your-aws-secret-access-key>"
          region: "<your-aws-region>"
          bucket: "<your-s3-bucket-name>"
    datasources:
      postgres:
        url: jdbc:postgresql://<your-rds-url-endpoint>:5432/kestra
        driver-class-name: org.postgresql.Driver
        username: "<your_username>"
        password: "<your_password>"
```

Everything under `configurations.application` ends up in a ConfigMap. For production, put the credentials in a Kubernetes Secret as a Kestra config file and list its `name` and `key` under `configurations.secrets`.

Then install Kestra:

```shell
helm upgrade --install my-kestra kestra/kestra -f values.yaml
```

## Access Kestra UI
Forward the service port, then open `http://localhost:8080`:

```shell
kubectl port-forward service/my-kestra 8080:8080
```

To use an Application Load Balancer (ALB), follow the [AWS Load Balancer Controller installation guide](https://docs.aws.amazon.com/eks/latest/userguide/lbc-helm.html) to set up IAM permissions and install the controller. Then [create an Ingress](https://docs.aws.amazon.com/eks/latest/userguide/alb-ingress.html) for the `my-kestra` service on port `8080` with the annotation `alb.ingress.kubernetes.io/target-type: ip`.

## Next steps

Reach out via [Slack](/slack) if you encounter any issues or have questions about deploying Kestra to production.
