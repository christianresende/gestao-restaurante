-- ============================================
-- SCHEMA DO BANCO DE DADOS - GESTÃO DE RESTAURANTE
-- ============================================
-- Este arquivo contém todas as tabelas, relacionamentos e políticas RLS
-- Execute este script no SQL Editor do Supabase

-- ============================================
-- EXTENSÕES
-- ============================================
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- TABELA: restaurantes
-- ============================================
-- Armazena informações dos restaurantes (multi-tenant)
CREATE TABLE IF NOT EXISTS restaurantes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  nome VARCHAR(255) NOT NULL,
  endereco TEXT,
  telefone VARCHAR(20),
  email VARCHAR(255),
  horario_funcionamento TEXT,
  logo_url TEXT,
  stripe_customer_id VARCHAR(255),
  stripe_subscription_id VARCHAR(255),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- TABELA: usuarios
-- ============================================
-- Armazena informações dos funcionários/usuários do sistema
-- Relaciona com auth.users do Supabase através do id
CREATE TABLE IF NOT EXISTS usuarios (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  restaurante_id UUID NOT NULL REFERENCES restaurantes(id) ON DELETE CASCADE,
  email VARCHAR(255) NOT NULL,
  nome VARCHAR(255) NOT NULL,
  cargo VARCHAR(50) NOT NULL CHECK (cargo IN ('admin', 'garcom', 'cozinha')),
  ativo BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- TABELA: mesas
-- ============================================
-- Armazena informações das mesas do restaurante
CREATE TABLE IF NOT EXISTS mesas (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  restaurante_id UUID NOT NULL REFERENCES restaurantes(id) ON DELETE CASCADE,
  numero VARCHAR(50) NOT NULL,
  capacidade INTEGER NOT NULL CHECK (capacidade > 0),
  status VARCHAR(20) NOT NULL DEFAULT 'livre' CHECK (status IN ('livre', 'ocupada', 'reservada')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(restaurante_id, numero)
);

-- ============================================
-- TABELA: cardapio
-- ============================================
-- Armazena itens do cardápio (pratos, bebidas, etc.)
CREATE TABLE IF NOT EXISTS cardapio (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  restaurante_id UUID NOT NULL REFERENCES restaurantes(id) ON DELETE CASCADE,
  nome VARCHAR(255) NOT NULL,
  descricao TEXT,
  preco DECIMAL(10, 2) NOT NULL CHECK (preco >= 0),
  categoria VARCHAR(100) NOT NULL,
  imagem_url TEXT,
  ativo BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- TABELA: pedidos
-- ============================================
-- Armazena informações dos pedidos
CREATE TABLE IF NOT EXISTS pedidos (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  restaurante_id UUID NOT NULL REFERENCES restaurantes(id) ON DELETE CASCADE,
  mesa_id UUID REFERENCES mesas(id) ON DELETE SET NULL,
  usuario_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
  status VARCHAR(20) NOT NULL DEFAULT 'em_preparo' CHECK (status IN ('em_preparo', 'pronto', 'entregue', 'cancelado')),
  valor_total DECIMAL(10, 2) NOT NULL DEFAULT 0 CHECK (valor_total >= 0),
  observacoes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- TABELA: pedido_itens
-- ============================================
-- Armazena os itens de cada pedido
CREATE TABLE IF NOT EXISTS pedido_itens (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  pedido_id UUID NOT NULL REFERENCES pedidos(id) ON DELETE CASCADE,
  item_cardapio_id UUID NOT NULL REFERENCES cardapio(id) ON DELETE RESTRICT,
  quantidade INTEGER NOT NULL CHECK (quantidade > 0),
  preco_unitario DECIMAL(10, 2) NOT NULL CHECK (preco_unitario >= 0),
  subtotal DECIMAL(10, 2) NOT NULL CHECK (subtotal >= 0),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- TABELA: estoque
-- ============================================
-- Armazena informações do estoque de ingredientes/produtos
CREATE TABLE IF NOT EXISTS estoque (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  restaurante_id UUID NOT NULL REFERENCES restaurantes(id) ON DELETE CASCADE,
  nome VARCHAR(255) NOT NULL,
  quantidade DECIMAL(10, 2) NOT NULL DEFAULT 0 CHECK (quantidade >= 0),
  unidade_medida VARCHAR(50) NOT NULL DEFAULT 'unidade',
  estoque_minimo DECIMAL(10, 2) NOT NULL DEFAULT 0 CHECK (estoque_minimo >= 0),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(restaurante_id, nome)
);

-- ============================================
-- TABELA: reservas
-- ============================================
-- Armazena informações das reservas de mesas
CREATE TABLE IF NOT EXISTS reservas (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  restaurante_id UUID NOT NULL REFERENCES restaurantes(id) ON DELETE CASCADE,
  mesa_id UUID NOT NULL REFERENCES mesas(id) ON DELETE CASCADE,
  nome_cliente VARCHAR(255) NOT NULL,
  telefone VARCHAR(20),
  email VARCHAR(255),
  data_hora TIMESTAMP WITH TIME ZONE NOT NULL,
  numero_pessoas INTEGER NOT NULL CHECK (numero_pessoas > 0),
  observacoes TEXT,
  status VARCHAR(20) NOT NULL DEFAULT 'confirmada' CHECK (status IN ('confirmada', 'cancelada', 'concluida')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- ÍNDICES PARA PERFORMANCE
-- ============================================
CREATE INDEX IF NOT EXISTS idx_usuarios_restaurante ON usuarios(restaurante_id);
CREATE INDEX IF NOT EXISTS idx_usuarios_email ON usuarios(email);
CREATE INDEX IF NOT EXISTS idx_mesas_restaurante ON mesas(restaurante_id);
CREATE INDEX IF NOT EXISTS idx_mesas_status ON mesas(status);
CREATE INDEX IF NOT EXISTS idx_cardapio_restaurante ON cardapio(restaurante_id);
CREATE INDEX IF NOT EXISTS idx_cardapio_categoria ON cardapio(categoria);
CREATE INDEX IF NOT EXISTS idx_cardapio_ativo ON cardapio(ativo);
CREATE INDEX IF NOT EXISTS idx_pedidos_restaurante ON pedidos(restaurante_id);
CREATE INDEX IF NOT EXISTS idx_pedidos_mesa ON pedidos(mesa_id);
CREATE INDEX IF NOT EXISTS idx_pedidos_status ON pedidos(status);
CREATE INDEX IF NOT EXISTS idx_pedidos_data ON pedidos(created_at);
CREATE INDEX IF NOT EXISTS idx_pedido_itens_pedido ON pedido_itens(pedido_id);
CREATE INDEX IF NOT EXISTS idx_estoque_restaurante ON estoque(restaurante_id);
CREATE INDEX IF NOT EXISTS idx_reservas_restaurante ON reservas(restaurante_id);
CREATE INDEX IF NOT EXISTS idx_reservas_mesa ON reservas(mesa_id);
CREATE INDEX IF NOT EXISTS idx_reservas_data ON reservas(data_hora);
CREATE INDEX IF NOT EXISTS idx_reservas_status ON reservas(status);

-- ============================================
-- FUNÇÕES E TRIGGERS
-- ============================================

-- Função para atualizar updated_at automaticamente
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers para atualizar updated_at
CREATE TRIGGER update_restaurantes_updated_at BEFORE UPDATE ON restaurantes
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_usuarios_updated_at BEFORE UPDATE ON usuarios
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_mesas_updated_at BEFORE UPDATE ON mesas
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_cardapio_updated_at BEFORE UPDATE ON cardapio
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_pedidos_updated_at BEFORE UPDATE ON pedidos
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_estoque_updated_at BEFORE UPDATE ON estoque
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_reservas_updated_at BEFORE UPDATE ON reservas
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================

-- Habilitar RLS em todas as tabelas
ALTER TABLE restaurantes ENABLE ROW LEVEL SECURITY;
ALTER TABLE usuarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE mesas ENABLE ROW LEVEL SECURITY;
ALTER TABLE cardapio ENABLE ROW LEVEL SECURITY;
ALTER TABLE pedidos ENABLE ROW LEVEL SECURITY;
ALTER TABLE pedido_itens ENABLE ROW LEVEL SECURITY;
ALTER TABLE estoque ENABLE ROW LEVEL SECURITY;
ALTER TABLE reservas ENABLE ROW LEVEL SECURITY;

-- ============================================
-- POLÍTICAS RLS: restaurantes
-- ============================================
-- Usuários só podem ver/editar o próprio restaurante
CREATE POLICY "Usuários podem ver seu restaurante"
  ON restaurantes FOR SELECT
  USING (
    id IN (
      SELECT restaurante_id FROM usuarios WHERE id = auth.uid()
    )
  );

CREATE POLICY "Usuários admin podem atualizar seu restaurante"
  ON restaurantes FOR UPDATE
  USING (
    id IN (
      SELECT restaurante_id FROM usuarios 
      WHERE id = auth.uid() AND cargo = 'admin'
    )
  );

-- ============================================
-- POLÍTICAS RLS: usuarios
-- ============================================
-- Usuários podem ver outros usuários do mesmo restaurante
CREATE POLICY "Usuários podem ver colegas do mesmo restaurante"
  ON usuarios FOR SELECT
  USING (
    restaurante_id IN (
      SELECT restaurante_id FROM usuarios WHERE id = auth.uid()
    )
  );

-- Apenas admins podem inserir/atualizar/deletar usuários
CREATE POLICY "Admins podem gerenciar usuários"
  ON usuarios FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM usuarios
      WHERE id = auth.uid() AND cargo = 'admin'
      AND restaurante_id = usuarios.restaurante_id
    )
  );

-- ============================================
-- POLÍTICAS RLS: mesas
-- ============================================
CREATE POLICY "Usuários podem ver mesas do seu restaurante"
  ON mesas FOR SELECT
  USING (
    restaurante_id IN (
      SELECT restaurante_id FROM usuarios WHERE id = auth.uid()
    )
  );

CREATE POLICY "Usuários podem gerenciar mesas do seu restaurante"
  ON mesas FOR ALL
  USING (
    restaurante_id IN (
      SELECT restaurante_id FROM usuarios WHERE id = auth.uid()
    )
  );

-- ============================================
-- POLÍTICAS RLS: cardapio
-- ============================================
CREATE POLICY "Usuários podem ver cardápio do seu restaurante"
  ON cardapio FOR SELECT
  USING (
    restaurante_id IN (
      SELECT restaurante_id FROM usuarios WHERE id = auth.uid()
    )
  );

CREATE POLICY "Usuários podem gerenciar cardápio do seu restaurante"
  ON cardapio FOR ALL
  USING (
    restaurante_id IN (
      SELECT restaurante_id FROM usuarios WHERE id = auth.uid()
    )
  );

-- ============================================
-- POLÍTICAS RLS: pedidos
-- ============================================
CREATE POLICY "Usuários podem ver pedidos do seu restaurante"
  ON pedidos FOR SELECT
  USING (
    restaurante_id IN (
      SELECT restaurante_id FROM usuarios WHERE id = auth.uid()
    )
  );

CREATE POLICY "Usuários podem criar pedidos no seu restaurante"
  ON pedidos FOR INSERT
  WITH CHECK (
    restaurante_id IN (
      SELECT restaurante_id FROM usuarios WHERE id = auth.uid()
    )
  );

CREATE POLICY "Usuários podem atualizar pedidos do seu restaurante"
  ON pedidos FOR UPDATE
  USING (
    restaurante_id IN (
      SELECT restaurante_id FROM usuarios WHERE id = auth.uid()
    )
  );

-- ============================================
-- POLÍTICAS RLS: pedido_itens
-- ============================================
CREATE POLICY "Usuários podem ver itens de pedidos do seu restaurante"
  ON pedido_itens FOR SELECT
  USING (
    pedido_id IN (
      SELECT id FROM pedidos
      WHERE restaurante_id IN (
        SELECT restaurante_id FROM usuarios WHERE id = auth.uid()
      )
    )
  );

CREATE POLICY "Usuários podem gerenciar itens de pedidos do seu restaurante"
  ON pedido_itens FOR ALL
  USING (
    pedido_id IN (
      SELECT id FROM pedidos
      WHERE restaurante_id IN (
        SELECT restaurante_id FROM usuarios WHERE id = auth.uid()
      )
    )
  );

-- ============================================
-- POLÍTICAS RLS: estoque
-- ============================================
CREATE POLICY "Usuários podem ver estoque do seu restaurante"
  ON estoque FOR SELECT
  USING (
    restaurante_id IN (
      SELECT restaurante_id FROM usuarios WHERE id = auth.uid()
    )
  );

CREATE POLICY "Usuários podem gerenciar estoque do seu restaurante"
  ON estoque FOR ALL
  USING (
    restaurante_id IN (
      SELECT restaurante_id FROM usuarios WHERE id = auth.uid()
    )
  );

-- ============================================
-- POLÍTICAS RLS: reservas
-- ============================================
CREATE POLICY "Usuários podem ver reservas do seu restaurante"
  ON reservas FOR SELECT
  USING (
    restaurante_id IN (
      SELECT restaurante_id FROM usuarios WHERE id = auth.uid()
    )
  );

CREATE POLICY "Usuários podem gerenciar reservas do seu restaurante"
  ON reservas FOR ALL
  USING (
    restaurante_id IN (
      SELECT restaurante_id FROM usuarios WHERE id = auth.uid()
    )
  );

-- ============================================
-- DADOS INICIAIS (OPCIONAL - PARA TESTES)
-- ============================================
-- Descomente e ajuste conforme necessário para popular dados iniciais

/*
-- Exemplo de restaurante (você precisará criar o usuário no auth primeiro)
INSERT INTO restaurantes (id, nome, endereco, telefone, email, horario_funcionamento)
VALUES (
  '00000000-0000-0000-0000-000000000001',
  'Restaurante Exemplo',
  'Rua Exemplo, 123',
  '(11) 99999-9999',
  'contato@exemplo.com',
  'Segunda a Sexta: 11h às 22h | Sábado e Domingo: 12h às 23h'
);

-- Exemplo de mesas
INSERT INTO mesas (restaurante_id, numero, capacidade, status)
VALUES
  ('00000000-0000-0000-0000-000000000001', 'Mesa 1', 4, 'livre'),
  ('00000000-0000-0000-0000-000000000001', 'Mesa 2', 2, 'livre'),
  ('00000000-0000-0000-0000-000000000001', 'Mesa 3', 6, 'livre'),
  ('00000000-0000-0000-0000-000000000001', 'Mesa 4', 4, 'livre'),
  ('00000000-0000-0000-0000-000000000001', 'Mesa 5', 8, 'livre');

-- Exemplo de cardápio
INSERT INTO cardapio (restaurante_id, nome, descricao, preco, categoria, ativo)
VALUES
  ('00000000-0000-0000-0000-000000000001', 'Hambúrguer Clássico', 'Hambúrguer artesanal com queijo, alface e tomate', 25.90, 'Pratos Principais', true),
  ('00000000-0000-0000-0000-000000000001', 'Batata Frita', 'Porção de batatas fritas crocantes', 12.90, 'Acompanhamentos', true),
  ('00000000-0000-0000-0000-000000000001', 'Coca-Cola', 'Refrigerante 350ml', 5.90, 'Bebidas', true),
  ('00000000-0000-0000-0000-000000000001', 'Brownie com Sorvete', 'Brownie quente com sorvete de creme', 18.90, 'Sobremesas', true);

-- Exemplo de estoque
INSERT INTO estoque (restaurante_id, nome, quantidade, unidade_medida, estoque_minimo)
VALUES
  ('00000000-0000-0000-0000-000000000001', 'Carne Moída', 50.0, 'kg', 10.0),
  ('00000000-0000-0000-0000-000000000001', 'Pão de Hambúrguer', 100, 'unidade', 20),
  ('00000000-0000-0000-0000-000000000001', 'Queijo', 20.0, 'kg', 5.0),
  ('00000000-0000-0000-0000-000000000001', 'Batata', 100.0, 'kg', 30.0);
*/

