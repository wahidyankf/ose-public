defmodule OseWebWeb.MarkdownBody do
  @moduledoc """
  Renders the body tree of a content page through HEEx. HEEx escapes every text and attribute value. A link or image
  address keeps only a scheme on the allow-list, and an attribute off the allow-list is dropped. A tag outside the
  page vocabulary shows its children without the tag, and a tag whose contents are code or hidden markup, such as
  script or style, renders nothing. No HTML string is passed to a raw render.
  """

  use Phoenix.Component

  @attributes ~w(alt checked class colspan datetime disabled height id loading open rel rowspan start target title type width)
  @url_attributes ~w(href src)
  @schemes ~w(http https mailto)
  @style_pattern ~r/\A\s*text-align:\s*(?:left|right|center);?\s*\z/
  @dropped_tags ~w(iframe noscript object script style template textarea title)
  # Control characters and spaces that a browser drops from an address before it reads the scheme.
  @hidden_characters ~r/[\x00-\x20\x7F]/

  attr(:nodes, :list, required: true)

  @doc "The body tree of a content page, rendered as HTML elements."
  @spec markdown_body(map()) :: Phoenix.LiveView.Rendered.t()
  def markdown_body(assigns) do
    ~H"""
    <%= for node <- @nodes do %><.content_node node={node} /><% end %>
    """
  end

  attr(:node, :any, required: true)

  defp content_node(%{node: text} = assigns) when is_binary(text) do
    ~H"{@node}"
  end

  defp content_node(%{node: %{tag: tag}} = assigns) when tag in @dropped_tags do
    assigns = assigns

    ~H""
  end

  defp content_node(%{node: %{tag: "a"} = element} = assigns) do
    assigns = assign(assigns, attrs: attributes(element), children: element.children)
    ~H"<a {@attrs}><.markdown_body nodes={@children} /></a>"
  end

  defp content_node(%{node: %{tag: "abbr"} = element} = assigns) do
    assigns = assign(assigns, attrs: attributes(element), children: element.children)
    ~H"<abbr {@attrs}><.markdown_body nodes={@children} /></abbr>"
  end

  defp content_node(%{node: %{tag: "b"} = element} = assigns) do
    assigns = assign(assigns, attrs: attributes(element), children: element.children)
    ~H"<b {@attrs}><.markdown_body nodes={@children} /></b>"
  end

  defp content_node(%{node: %{tag: "blockquote"} = element} = assigns) do
    assigns = assign(assigns, attrs: attributes(element), children: element.children)
    ~H"<blockquote {@attrs}><.markdown_body nodes={@children} /></blockquote>"
  end

  defp content_node(%{node: %{tag: "cite"} = element} = assigns) do
    assigns = assign(assigns, attrs: attributes(element), children: element.children)
    ~H"<cite {@attrs}><.markdown_body nodes={@children} /></cite>"
  end

  defp content_node(%{node: %{tag: "code"} = element} = assigns) do
    assigns = assign(assigns, attrs: attributes(element), children: element.children)
    ~H"<code {@attrs}><.markdown_body nodes={@children} /></code>"
  end

  defp content_node(%{node: %{tag: "dd"} = element} = assigns) do
    assigns = assign(assigns, attrs: attributes(element), children: element.children)
    ~H"<dd {@attrs}><.markdown_body nodes={@children} /></dd>"
  end

  defp content_node(%{node: %{tag: "del"} = element} = assigns) do
    assigns = assign(assigns, attrs: attributes(element), children: element.children)
    ~H"<del {@attrs}><.markdown_body nodes={@children} /></del>"
  end

  defp content_node(%{node: %{tag: "details"} = element} = assigns) do
    assigns = assign(assigns, attrs: attributes(element), children: element.children)
    ~H"<details {@attrs}><.markdown_body nodes={@children} /></details>"
  end

  defp content_node(%{node: %{tag: "dfn"} = element} = assigns) do
    assigns = assign(assigns, attrs: attributes(element), children: element.children)
    ~H"<dfn {@attrs}><.markdown_body nodes={@children} /></dfn>"
  end

  defp content_node(%{node: %{tag: "dl"} = element} = assigns) do
    assigns = assign(assigns, attrs: attributes(element), children: element.children)
    ~H"<dl {@attrs}><.markdown_body nodes={@children} /></dl>"
  end

  defp content_node(%{node: %{tag: "dt"} = element} = assigns) do
    assigns = assign(assigns, attrs: attributes(element), children: element.children)
    ~H"<dt {@attrs}><.markdown_body nodes={@children} /></dt>"
  end

  defp content_node(%{node: %{tag: "div"} = element} = assigns) do
    assigns = assign(assigns, attrs: attributes(element), children: element.children)
    ~H"<div {@attrs}><.markdown_body nodes={@children} /></div>"
  end

  defp content_node(%{node: %{tag: "em"} = element} = assigns) do
    assigns = assign(assigns, attrs: attributes(element), children: element.children)
    ~H"<em {@attrs}><.markdown_body nodes={@children} /></em>"
  end

  defp content_node(%{node: %{tag: "figcaption"} = element} = assigns) do
    assigns = assign(assigns, attrs: attributes(element), children: element.children)
    ~H"<figcaption {@attrs}><.markdown_body nodes={@children} /></figcaption>"
  end

  defp content_node(%{node: %{tag: "figure"} = element} = assigns) do
    assigns = assign(assigns, attrs: attributes(element), children: element.children)
    ~H"<figure {@attrs}><.markdown_body nodes={@children} /></figure>"
  end

  defp content_node(%{node: %{tag: "h1"} = element} = assigns) do
    assigns = assign(assigns, attrs: attributes(element), children: element.children)
    ~H"<h1 {@attrs}><.markdown_body nodes={@children} /></h1>"
  end

  defp content_node(%{node: %{tag: "h2"} = element} = assigns) do
    assigns = assign(assigns, attrs: attributes(element), children: element.children)
    ~H"<h2 {@attrs}><.markdown_body nodes={@children} /></h2>"
  end

  defp content_node(%{node: %{tag: "h3"} = element} = assigns) do
    assigns = assign(assigns, attrs: attributes(element), children: element.children)
    ~H"<h3 {@attrs}><.markdown_body nodes={@children} /></h3>"
  end

  defp content_node(%{node: %{tag: "h4"} = element} = assigns) do
    assigns = assign(assigns, attrs: attributes(element), children: element.children)
    ~H"<h4 {@attrs}><.markdown_body nodes={@children} /></h4>"
  end

  defp content_node(%{node: %{tag: "h5"} = element} = assigns) do
    assigns = assign(assigns, attrs: attributes(element), children: element.children)
    ~H"<h5 {@attrs}><.markdown_body nodes={@children} /></h5>"
  end

  defp content_node(%{node: %{tag: "h6"} = element} = assigns) do
    assigns = assign(assigns, attrs: attributes(element), children: element.children)
    ~H"<h6 {@attrs}><.markdown_body nodes={@children} /></h6>"
  end

  defp content_node(%{node: %{tag: "i"} = element} = assigns) do
    assigns = assign(assigns, attrs: attributes(element), children: element.children)
    ~H"<i {@attrs}><.markdown_body nodes={@children} /></i>"
  end

  defp content_node(%{node: %{tag: "ins"} = element} = assigns) do
    assigns = assign(assigns, attrs: attributes(element), children: element.children)
    ~H"<ins {@attrs}><.markdown_body nodes={@children} /></ins>"
  end

  defp content_node(%{node: %{tag: "kbd"} = element} = assigns) do
    assigns = assign(assigns, attrs: attributes(element), children: element.children)
    ~H"<kbd {@attrs}><.markdown_body nodes={@children} /></kbd>"
  end

  defp content_node(%{node: %{tag: "li"} = element} = assigns) do
    assigns = assign(assigns, attrs: attributes(element), children: element.children)
    ~H"<li {@attrs}><.markdown_body nodes={@children} /></li>"
  end

  defp content_node(%{node: %{tag: "mark"} = element} = assigns) do
    assigns = assign(assigns, attrs: attributes(element), children: element.children)
    ~H"<mark {@attrs}><.markdown_body nodes={@children} /></mark>"
  end

  defp content_node(%{node: %{tag: "ol"} = element} = assigns) do
    assigns = assign(assigns, attrs: attributes(element), children: element.children)
    ~H"<ol {@attrs}><.markdown_body nodes={@children} /></ol>"
  end

  defp content_node(%{node: %{tag: "p"} = element} = assigns) do
    assigns = assign(assigns, attrs: attributes(element), children: element.children)
    ~H"<p {@attrs}><.markdown_body nodes={@children} /></p>"
  end

  defp content_node(%{node: %{tag: "pre"} = element} = assigns) do
    assigns = assign(assigns, attrs: attributes(element), children: element.children)
    ~H"<pre {@attrs}><.markdown_body nodes={@children} /></pre>"
  end

  defp content_node(%{node: %{tag: "q"} = element} = assigns) do
    assigns = assign(assigns, attrs: attributes(element), children: element.children)
    ~H"<q {@attrs}><.markdown_body nodes={@children} /></q>"
  end

  defp content_node(%{node: %{tag: "s"} = element} = assigns) do
    assigns = assign(assigns, attrs: attributes(element), children: element.children)
    ~H"<s {@attrs}><.markdown_body nodes={@children} /></s>"
  end

  defp content_node(%{node: %{tag: "small"} = element} = assigns) do
    assigns = assign(assigns, attrs: attributes(element), children: element.children)
    ~H"<small {@attrs}><.markdown_body nodes={@children} /></small>"
  end

  defp content_node(%{node: %{tag: "span"} = element} = assigns) do
    assigns = assign(assigns, attrs: attributes(element), children: element.children)
    ~H"<span {@attrs}><.markdown_body nodes={@children} /></span>"
  end

  defp content_node(%{node: %{tag: "strong"} = element} = assigns) do
    assigns = assign(assigns, attrs: attributes(element), children: element.children)
    ~H"<strong {@attrs}><.markdown_body nodes={@children} /></strong>"
  end

  defp content_node(%{node: %{tag: "sub"} = element} = assigns) do
    assigns = assign(assigns, attrs: attributes(element), children: element.children)
    ~H"<sub {@attrs}><.markdown_body nodes={@children} /></sub>"
  end

  defp content_node(%{node: %{tag: "summary"} = element} = assigns) do
    assigns = assign(assigns, attrs: attributes(element), children: element.children)
    ~H"<summary {@attrs}><.markdown_body nodes={@children} /></summary>"
  end

  defp content_node(%{node: %{tag: "sup"} = element} = assigns) do
    assigns = assign(assigns, attrs: attributes(element), children: element.children)
    ~H"<sup {@attrs}><.markdown_body nodes={@children} /></sup>"
  end

  defp content_node(%{node: %{tag: "table"} = element} = assigns) do
    assigns = assign(assigns, attrs: attributes(element), children: element.children)
    ~H"<table {@attrs}><.markdown_body nodes={@children} /></table>"
  end

  defp content_node(%{node: %{tag: "tbody"} = element} = assigns) do
    assigns = assign(assigns, attrs: attributes(element), children: element.children)
    ~H"<tbody {@attrs}><.markdown_body nodes={@children} /></tbody>"
  end

  defp content_node(%{node: %{tag: "td"} = element} = assigns) do
    assigns = assign(assigns, attrs: attributes(element), children: element.children)
    ~H"<td {@attrs}><.markdown_body nodes={@children} /></td>"
  end

  defp content_node(%{node: %{tag: "th"} = element} = assigns) do
    assigns = assign(assigns, attrs: attributes(element), children: element.children)
    ~H"<th {@attrs}><.markdown_body nodes={@children} /></th>"
  end

  defp content_node(%{node: %{tag: "thead"} = element} = assigns) do
    assigns = assign(assigns, attrs: attributes(element), children: element.children)
    ~H"<thead {@attrs}><.markdown_body nodes={@children} /></thead>"
  end

  defp content_node(%{node: %{tag: "tr"} = element} = assigns) do
    assigns = assign(assigns, attrs: attributes(element), children: element.children)
    ~H"<tr {@attrs}><.markdown_body nodes={@children} /></tr>"
  end

  defp content_node(%{node: %{tag: "u"} = element} = assigns) do
    assigns = assign(assigns, attrs: attributes(element), children: element.children)
    ~H"<u {@attrs}><.markdown_body nodes={@children} /></u>"
  end

  defp content_node(%{node: %{tag: "ul"} = element} = assigns) do
    assigns = assign(assigns, attrs: attributes(element), children: element.children)
    ~H"<ul {@attrs}><.markdown_body nodes={@children} /></ul>"
  end

  defp content_node(%{node: %{tag: "br"} = element} = assigns) do
    assigns = assign(assigns, :attrs, attributes(element))
    ~H"<br {@attrs} />"
  end

  defp content_node(%{node: %{tag: "hr"} = element} = assigns) do
    assigns = assign(assigns, :attrs, attributes(element))
    ~H"<hr {@attrs} />"
  end

  defp content_node(%{node: %{tag: "img"} = element} = assigns) do
    assigns = assign(assigns, :attrs, attributes(element))
    ~H"<img {@attrs} />"
  end

  defp content_node(%{node: %{tag: "input"} = element} = assigns) do
    assigns = assign(assigns, :attrs, attributes(element))
    ~H"<input {@attrs} />"
  end

  defp content_node(%{node: %{children: children}} = assigns) do
    assigns = assign(assigns, :children, children)
    ~H"<.markdown_body nodes={@children} />"
  end

  defp attributes(%{attrs: attrs}) do
    for {name, value} <- attrs, allowed?(name, value), do: {name, value}
  end

  defp allowed?(name, value) when name in @url_attributes, do: safe_address?(value)
  defp allowed?("style", value), do: Regex.match?(@style_pattern, value)
  defp allowed?(name, _), do: name in @attributes

  defp safe_address?(address) do
    visible = Regex.replace(@hidden_characters, address, "")

    case URI.parse(visible) do
      %URI{scheme: nil} -> true
      %URI{scheme: scheme} -> String.downcase(scheme) in @schemes
    end
  end
end
