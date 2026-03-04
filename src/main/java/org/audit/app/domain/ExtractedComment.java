package org.audit.app.domain;

import java.io.Serializable;
import java.time.Instant;

import org.springframework.data.mongodb.core.mapping.Field;

public class ExtractedComment implements Serializable {
    private static final long serialVersionUID = 1L;

    @Field("author")
    private String author;

    @Field("text")
    private String text;

    @Field("quote")
    private String quote;

    @Field("date")
    private Instant date;

    public String getAuthor() { return author; }
    public void setAuthor(String author) { this.author = author; }

    public String getText() { return text; }
    public void setText(String text) { this.text = text; }

    public String getQuote() { return quote; }
    public void setQuote(String quote) { this.quote = quote; }

    public Instant getDate() { return date; }
    public void setDate(Instant date) { this.date = date; }
}
